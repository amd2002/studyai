import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildDailyPart,
  completeDailyPart,
  courseUpTo,
  dailyPlan,
  learntPortions,
  mastery,
  portionCount,
} from '../js/core/daily.js';
import { parseCourse } from '../js/core/course.js';
import { glossOf } from '../js/core/gloss.js';
import { wordsOf } from '../js/core/tokenizer.js';
import { LESSON, missingLesson } from '../js/core/path.js';
import { emptyProgress, review } from '../js/core/progress.js';
import { SAMPLE_COURSES } from './fixtures/courses.js';

const TODAY = '2026-12-24';
const TOMORROW = '2026-12-25';
const [course] = SAMPLE_COURSES;
const contextFor = (progress, courses = [course]) => ({ courses, progress, canListen: true });

function finishPart(context, today = TODAY) {
  const { next } = dailyPlan(context, today);
  const exercises = buildDailyPart(next, context);
  completeDailyPart(context.progress, next, context.courses);
  return { part: next.part, exercises };
}

test('sans cours, pas de séance', () => {
  assert.equal(dailyPlan(contextFor(emptyProgress(), []), TODAY), null);
});

test('le premier jour commence par apprendre, puis comprendre et écrire', () => {
  const context = contextFor(emptyProgress());
  const parts = [1, 2, 3].map(() => finishPart(context).part);
  assert.deepEqual(parts, ['learn', 'understand', 'write']);
  assert.equal(dailyPlan(context, TODAY).isResting, true);
  assert.equal(learntPortions(context.progress, course), 1);
  assert.equal(dailyPlan(context, TOMORROW).day, 2);
});

test('les portions réunies redonnent tout le cours', () => {
  for (const sample of SAMPLE_COURSES) {
    const whole = courseUpTo(sample, portionCount(sample));
    assert.deepEqual(whole, sample);
  }
});

/** Les vrais cours ont un mot à mot complet ; ceux des tests n'en ont pas. */
const withGlossary = (sample) => ({
  ...sample,
  glossary: sample.sentences
    .flatMap(wordsOf)
    .map(({ zh, py }) => ({ zh, py, fr: `sens de ${zh}` })),
});

test('chaque étape n’interroge que sur ce qui a été montré', () => {
  for (const sample of SAMPLE_COURSES.map(withGlossary)) {
    const context = contextFor(emptyProgress(), [sample]);
    for (let day = 1; day <= portionCount(sample); day++) {
      const known = courseUpTo(sample, day);
      const shown = [
        ...known.sentences.flatMap((sentence) => glossOf(sentence, known)),
        ...known.words,
        ...known.sentences,
        ...known.grammar.map((g) => ({ zh: g.keyword })),
      ];
      const isShown = ({ zh }) => shown.some((entry) => entry.zh === zh);
      const today = `2027-01-${String(day).padStart(2, '0')}`;
      for (const { part, exercises } of [1, 2, 3].map(() => finishPart(context, today))) {
        assert.ok(exercises.length > 0, part);
        for (const { options = [] } of exercises) {
          assert.ok(options.every(isShown), `${sample.id}, jour ${day}, ${part}`);
        }
      }
    }
  }
});

test('le lendemain commence par ce qui est à revoir, sans choix proposés pour les mots', () => {
  const context = contextFor(emptyProgress());
  finishPart(context);
  const { words } = courseUpTo(course, 1);
  const yesterday = new Date(2026, 11, 24, 12);
  context.progress.words[words[0].zh] = review(undefined, true, yesterday);
  const { part, exercises } = finishPart(context, TOMORROW);
  assert.equal(part, 'recall');
  assert.deepEqual(
    exercises.map(({ kind, practises }) => [kind, practises]),
    [['recall', words[0].zh]],
  );
});

test('un cours appris en entier ouvre ses leçons, et la séance fait relire', () => {
  const context = contextFor(emptyProgress());
  for (let day = 1; day <= portionCount(course); day++) {
    for (let i = 0; i < 3; i++) finishPart(context, `2027-01-0${day}`);
  }
  assert.equal(missingLesson(context.progress, course.id, LESSON.SUMMARY), null);
  const plan = dailyPlan(context, '2027-02-01');
  assert.equal(plan.isNew, false);
  assert.ok(buildDailyPart(plan.next, context).every(({ kind }) => kind !== 'learn'));
});

test('la maîtrise demande plusieurs réussites', () => {
  const progress = emptyProgress();
  assert.deepEqual(mastery(progress, course), { read: 0, understand: 0, write: 0 });
  for (const { zh } of course.words) progress.words[zh] = { l: 1, d: TODAY, t: 0 };
  assert.ok(Math.abs(mastery(progress, course).read - 1 / 3) < 1e-9);
  for (const { zh } of course.words) progress.words[zh] = { l: 5, d: TODAY, t: 0 };
  assert.equal(mastery(progress, course).read, 1);
});

test('la leçon suivante attend que tous les caractères aient été écrits', () => {
  const context = contextFor(emptyProgress(), SAMPLE_COURSES.slice(0, 2));
  const { progress } = context;
  progress.learnt[course.id] = portionCount(course);
  assert.deepEqual(
    [dailyPlan(context, TODAY).course.id, dailyPlan(context, TODAY).isNew],
    [course.id, false],
  );
  for (const char of course.words.map(({ zh }) => zh).join(''))
    progress.hz[char] = { l: 1, d: TOMORROW, t: 0 };
  assert.equal(dailyPlan(context, TODAY).course.id, SAMPLE_COURSES[1].id);
});

test('un exercice du livre attend que sa phrase ait été montrée', () => {
  const [word] = course.words;
  const base = { task: 'Exercice du livre', help: [] };
  const exercises = [
    { ...base, type: 'build', after: 0, solution: course.sentences[0] },
    {
      ...base,
      type: 'choose',
      after: course.sentences.length - 1,
      solution: course.sentences.at(-1),
      lines: [course.sentences.at(-1)],
      options: [word, course.words[1]],
    },
  ];
  const withBook = parseCourse({ ...course, exercises }, course.id);
  assert.equal(withBook.exercises.length, 2);
  assert.equal(courseUpTo(withBook, 1).exercises.length, 1);
  assert.equal(courseUpTo(withBook, portionCount(withBook)).exercises.length, 2);

  const context = contextFor(emptyProgress(), [withBook]);
  finishPart(context);
  const { part, exercises: asked } = finishPart(context);
  assert.equal(part, 'understand');
  assert.equal(asked.at(-1).prompt, 'Exercice du livre');
  assert.equal(asked.filter(({ optionsIn }) => optionsIn === 'book').length, 0);
});

test('un exercice du livre incomplet est écarté', () => {
  const [solution] = course.sentences;
  const valid = { type: 'build', task: 'Exercice', after: 0, solution, help: [] };
  const wrong = [
    { ...valid, after: 999 },
    { ...valid, type: 'inconnu' },
    { ...valid, solution: null },
    { ...valid, type: 'choose' },
    null,
  ];
  assert.deepEqual(parseCourse({ ...course, exercises: [valid, ...wrong] }, 'c1').exercises, [
    valid,
  ]);
  assert.equal('exercises' in parseCourse({ ...course, exercises: wrong }, 'c1'), false);
});

/** Fait des séances, un jour après l'autre, jusqu'à ce que la leçon soit apprise en entier. */
function learnWhole(target, context) {
  const parts = [];
  while (learntPortions(context.progress, target) < portionCount(target)) {
    parts.push(dailyPlan(context, TODAY).course.id);
    finishPart(context);
    for (const { zh } of context.courses.flatMap(({ words }) => words)) {
      for (const char of zh) context.progress.hz[char] = { l: 3, d: '2099-01-01', t: 1 };
    }
  }
  return parts;
}

test('une leçon plus petite ajoutée après attend la fin de celle qui est commencée', () => {
  const [small, big] = SAMPLE_COURSES;
  const progress = emptyProgress();
  finishPart(contextFor(progress, [big]));
  const both = contextFor(progress, [small, big]);
  assert.ok(learnWhole(big, both).every((id) => id === big.id));
});

test('« Comprendre » porte sur la leçon apprise, même si une plus grande est finie', () => {
  const [small, big] = SAMPLE_COURSES;
  const progress = emptyProgress();
  learnWhole(big, contextFor(progress, [big]));
  progress.daily = {};
  const both = contextFor(progress, [small, big]);
  assert.equal(dailyPlan(both, TODAY).course.id, small.id);
  learnWhole(small, both);
  assert.equal(dailyPlan(both, TODAY).next.part, 'understand');
  assert.equal(dailyPlan(both, TODAY).course.id, small.id);
});

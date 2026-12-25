import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LAST_COPY,
  buildCopyLesson,
  buildLesson,
  buildReview,
  copyCount,
  orderSentence,
  shortSentences,
} from '../js/core/exercises.js';
import {
  LESSON,
  PATH,
  isChestReady,
  missingLesson,
  nextLessonId,
  pathOf,
} from '../js/core/path.js';
import { emptyProgress } from '../js/core/progress.js';
import { Session } from '../js/core/session.js';
import { SAMPLE_COURSES as courses } from './fixtures/courses.js';

const REPEATS = 25; // Les leçons sont tirées au hasard.
const progressWithWords = () => {
  const progress = emptyProgress();
  for (const { words } of courses)
    for (const { zh } of words) progress.words[zh] = { l: 1, d: '2020-01-01', t: 0 };
  return progress;
};

function assertSolvable(exercise) {
  if (exercise.kind === 'choice') {
    assert.ok(exercise.options.some((option) => option.zh === exercise.answer));
    const count = exercise.options.length;
    assert.ok(count >= 3 && count <= 4);
    for (const key of ['zh', 'fr']) {
      assert.equal(
        new Set(exercise.options.map((option) => option[key])).size,
        count,
        exercise.answer,
      );
    }
  }
  if (exercise.kind === 'order') {
    const chips = exercise.chips.map((chip) => chip.zh).sort((a, b) => b.length - a.length);
    const letters = [...chips.join('')].sort().join('');
    for (const char of exercise.answer) assert.ok(letters.includes(char));
    assert.ok(exercise.chips.length <= 15);
  }
  if (exercise.kind === 'pairs')
    assert.equal(new Set(exercise.left.map((w) => w.fr)).size, exercise.left.length);
}

const lessonsOf = (course) =>
  pathOf(course)
    .filter(({ type }) => type === 'lesson')
    .map(({ number }) => number);

test('toutes les leçons de tous les cours ont une solution', () => {
  for (const progress of [emptyProgress(), progressWithWords()]) {
    for (const canListen of [true, false]) {
      for (const course of courses) {
        for (const number of lessonsOf(course)) {
          for (let i = 0; i < REPEATS; i++) {
            const exercises = buildLesson(course, number, { courses, progress, canListen });
            assert.ok(exercises.length >= 9, `${course.id}-${number} : ${exercises.length}`);
            exercises.forEach(assertSolvable);
          }
        }
      }
    }
  }
});

test('sans son, aucune question de mots ne demande d’écouter', () => {
  const exercises = buildLesson(courses[0], LESSON.WORDS_1, {
    courses,
    progress: emptyProgress(),
    canListen: false,
  });
  assert.ok(exercises.every((exercise) => !exercise.stimulus?.listen));
});

test('la révision ne propose que des mots déjà vus', () => {
  assert.deepEqual(buildReview({ courses, progress: emptyProgress(), canListen: true }), []);
  const progress = emptyProgress();
  progress.words.附近 = { l: 0, d: '2020-01-01', t: 0 };
  const [exercise] = buildReview({ courses, progress, canListen: true });
  assert.equal(exercise.practises, '附近');
});

test('un exercice raté revient à la fin, avec le modèle pour l’écriture', () => {
  const session = new Session({
    exercises: [{ kind: 'write', withModel: false }, { kind: 'choice' }],
  });
  session.answer(false);
  session.advance();
  assert.equal(session.exercises.length, 3);
  assert.equal(session.exercises[2].withModel, true);
  session.advance();
  session.answer(true);
  session.advance();
  assert.ok(session.isFinished);
  assert.equal(session.xp, 10);
});

test('le coffre attend toutes ses leçons', () => {
  const progress = emptyProgress();
  const chest = PATH.find((step) => step.key === 'c0');
  assert.equal(nextLessonId(progress, courses), 's1-7');
  progress.done = { 's1-7': 1, 's1-0': 1, 's1-1': 1 };
  assert.equal(isChestReady(progress, 's1', chest), false);
  assert.equal(nextLessonId(progress, courses), 's1-6');
  progress.done['s1-6'] = 1;
  assert.equal(isChestReady(progress, 's1', chest), true);
});

test('un cours tout seul a aussi des leçons solubles', () => {
  for (const course of courses) {
    for (const number of lessonsOf(course)) {
      const context = { courses: [course], progress: emptyProgress(), canListen: true };
      for (let i = 0; i < REPEATS; i++)
        buildLesson(course, number, context).forEach(assertSolvable);
    }
  }
});

test('le pinyin d’un choix ne trahit pas la bonne réponse', () => {
  const context = { courses: [courses[0]], progress: emptyProgress(), canListen: false };
  const choices = buildLesson(courses[0], LESSON.GRAMMAR, context).filter(
    (e) => e.kind === 'choice',
  );
  for (const { options } of choices) assert.ok(options.every((option) => option.py));
});

test('un mot est montré avant d’être demandé, et les choix sont des mots déjà montrés', () => {
  for (const course of courses) {
    const context = { courses, progress: emptyProgress(), canListen: true };
    const taught = new Set();
    for (const number of [LESSON.WORDS_1, LESSON.WORDS_2]) {
      for (const exercise of buildLesson(course, number, context)) {
        if (exercise.kind === 'learn') taught.add(exercise.item.zh);
        const asked = exercise.options ?? exercise.left ?? [];
        for (const { zh } of asked) assert.ok(taught.has(zh), `${zh} demandé trop tôt`);
      }
    }
    assert.equal(taught.size, course.words.length);
  }
});

test('« Découvrir » montre tout le texte sans poser de question', () => {
  const lesson = buildLesson(courses[0], LESSON.DISCOVER, { courses });
  assert.deepEqual(
    lesson.map(({ kind, item }) => [kind, item.zh]),
    courses[0].sentences.map(({ zh }) => ['learn', zh]),
  );
});

test('les leçons s’ouvrent dans l’ordre, et une leçon faite reste ouverte', () => {
  const progress = emptyProgress();
  assert.equal(missingLesson(progress, 's1', LESSON.DISCOVER), null);
  assert.equal(missingLesson(progress, 's1', LESSON.SUMMARY), LESSON.DISCOVER);
  progress.done['s1-7'] = 1;
  assert.equal(missingLesson(progress, 's1', LESSON.WORDS_1), null);
  assert.equal(missingLesson(progress, 's1', LESSON.WORDS_2), LESSON.WORDS_1);
  progress.done['s1-4'] = 1;
  assert.equal(missingLesson(progress, 's1', LESSON.LISTENING), null);
});

test('après une erreur, la fiche revient avant la question', () => {
  const refresher = { kind: 'learn' };
  const session = new Session({ exercises: [{ kind: 'choice', refresher }] });
  session.answer(false);
  session.advance();
  assert.equal(session.current, refresher);
  session.advance();
  assert.equal(session.current.isRetry, true);
});

test('chaque exercice d’écoute a une version sans le son, qui ne donne pas la réponse', () => {
  const context = { courses, progress: emptyProgress(), canListen: true };
  const exercises = buildLesson(courses[0], LESSON.LISTENING, context);
  for (const { stimulus, withoutSound, optionsIn, answer } of exercises) {
    assert.ok(stimulus.listen);
    assert.ok(withoutSound.prompt && !withoutSound.stimulus.listen);
    if (optionsIn !== 'fr') assert.ok(!JSON.stringify(withoutSound).includes(answer));
  }
});

test('la leçon « Exercices du livre » n’existe que si le cours en a', () => {
  const numbers = (path) => path.map(({ number }) => number);
  assert.deepEqual(pathOf({}), PATH);
  const path = pathOf({ exercises: [{}] });
  assert.equal(numbers(path).at(-2), LESSON.BOOK);
  assert.equal(path.at(-1).key, 'c1');
});

test('peu de mots à placer, et ils redonnent toujours la phrase', () => {
  for (const course of courses) {
    for (const sentence of shortSentences(course.sentences, course)) {
      const { chips, answer, blocks } = orderSentence(sentence, course);
      assert.ok(chips.length <= 9, `${chips.length} mots pour ${sentence.zh}`);
      assert.equal(blocks.join(''), answer);
    }
  }
});

test('recopier : trois copies par caractère, toujours avec le modèle, les moins recopiés d’abord', () => {
  const words = [
    { zh: '你好', py: 'nǐ hǎo', fr: 'bonjour' },
    { zh: '好吃', py: 'hǎochī', fr: 'bon' },
    { zh: '水果', py: 'shuǐguǒ', fr: 'fruit' },
  ];
  const copied = { 你: 2 };
  const exercises = buildCopyLesson({ words }, { copied });
  assert.deepEqual([...new Set(exercises.map(({ char }) => char))], ['好', '吃', '水', '果']);
  assert.deepEqual(
    exercises.slice(0, 3).map(({ copy }) => copy),
    [1, 2, LAST_COPY],
  );
  assert.ok(exercises.every(({ withModel }) => withModel));
  assert.deepEqual(copyCount({ words }, { copied }), { done: 1, total: 5 });
});

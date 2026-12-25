import {
  bookExercise,
  charactersOf,
  grammarPoint,
  hearSentence,
  orderSentence,
  readWithoutPinyin,
  recallWord,
  shortSentences,
  splitEvenly,
  teachSentence,
  wordsLesson,
  writeCharacter,
  writingLesson,
} from './exercises.js';
import { dayKey } from './dates.js';
import { glossOf } from './gloss.js';
import { hanziByChar } from './hanzi.js';
import { LESSON, stepId } from './path.js';
import { ACQUIRED_LEVEL, completeStep, isDue } from './progress.js';
import { draw, shuffle, uniqueBy } from './random.js';

/**
 * La séance du jour : maîtriser un livre, une petite portion à la fois.
 * Se rappeler, apprendre, comprendre, écrire : quatre étapes, toujours dans cet ordre.
 *
 * @typedef {import('./course.js').Course} Course
 * @typedef {import('./progress.js').Progress} Progress
 * @typedef {{ part: string, courseId: string, learnt: number, day: string, count: number }} DailyStep
 */

export const PARTS = [
  { id: 'recall', name: 'Se rappeler', sign: '忆' },
  { id: 'learn', name: 'Apprendre', sign: '学' },
  { id: 'understand', name: 'Comprendre', sign: '读' },
  { id: 'write', name: 'Écrire', sign: '写' },
];

/** Peu à la fois : des séances courtes, qu'on peut refaire dans la journée. */
const SENTENCES_PER_DAY = 3;
const WORDS_PER_DAY = 4;
const RECALLED = { words: 6, phrases: 2, characters: 3 };
const CHARACTERS_PER_DAY = 3;
const SENTENCES_TO_BUILD = 3;
const SENTENCES_TO_HEAR = 2;

/* ---------- Portions d'un cours ---------- */

/** Nombre de portions : une par jour. */
const portionSizes = (course) =>
  splitEvenly(course.sentences, SENTENCES_PER_DAY).map(({ length }) => length);

export const portionCount = (course) => portionSizes(course).length;

/** Les leçons du parcours comptent aussi : inutile de réapprendre ce qui y a été vu. */
export function learntPortions(progress, course) {
  const lessons = [LESSON.DISCOVER, LESSON.WORDS_1, LESSON.WORDS_2];
  const isDoneInPath = lessons.every((number) => progress.done[stepId(course.id, number)]);
  return isDoneInPath ? portionCount(course) : (progress.learnt[course.id] ?? 0);
}

/**
 * Mots appris après `portions` portions : ceux du texte déjà lu, quelques-uns par jour.
 * Les mots en trop attendent la portion suivante ; la dernière prend tout ce qui reste.
 */
function wordsUpTo(course, portions) {
  const sizes = portionSizes(course);
  if (portions >= sizes.length) return course.words;
  let read = 0;
  let learnt = [];
  for (const size of sizes.slice(0, portions)) {
    read += size;
    const sentences = course.sentences.slice(0, read);
    const isNew = (word) =>
      !learnt.includes(word) && sentences.some(({ zh }) => zh.includes(word.zh));
    learnt = [...learnt, ...course.words.filter(isNew).slice(0, WORDS_PER_DAY)];
  }
  return course.words.filter((word) => learnt.includes(word));
}

/** Le cours réduit à ses premières portions : on n'interroge que sur ce qui a été montré. */
export function courseUpTo(course, portions) {
  const count = portionSizes(course)
    .slice(0, portions)
    .reduce((sum, size) => sum + size, 0);
  return {
    ...course,
    sentences: course.sentences.slice(0, count),
    words: wordsUpTo(course, portions),
    grammar: course.grammar.filter((point) => point.sentence < count),
    ...(course.exercises && {
      exercises: course.exercises.filter(({ after }) => after < count),
    }),
  };
}

const without = (list, removed) => list.filter((item) => !removed.includes(item));

function portion(course, number) {
  const known = courseUpTo(course, number);
  const before = courseUpTo(course, number - 1);
  return {
    known,
    alreadyKnown: before.words,
    sentences: without(known.sentences, before.sentences),
    words: without(known.words, before.words),
    grammar: without(known.grammar, before.grammar),
    exercises: without(known.exercises ?? [], before.exercises ?? []),
  };
}

/* ---------- Contenu des étapes ---------- */

const known = ({ courses, progress }) =>
  courses
    .map((course) => courseUpTo(course, learntPortions(progress, course)))
    .filter((course) => course.sentences.length);

const isDueIn = (memories, today) => (key) => memories[key] && isDue(memories[key], today);

/** Tout ce qui doit être revu aujourd'hui dans le livre. */
function dueItems({ courses, progress }, today) {
  const wordIsDue = isDueIn(progress.words, today);
  const phraseIsDue = isDueIn(progress.phrases, today);
  const characterIsDue = isDueIn(progress.hz, today);
  const words = courses.flatMap((course) => course.words.map((word) => ({ word, course })));
  const sentences = courses.flatMap((course) =>
    course.sentences.map((sentence) => ({ sentence, course })),
  );
  const pick = (items, count) => shuffle(items).slice(0, count);
  return {
    words: pick(
      uniqueBy(words, ({ word }) => word.zh).filter(({ word }) => wordIsDue(word.zh)),
      RECALLED.words,
    ),
    phrases: pick(
      sentences.filter(({ sentence }) => phraseIsDue(sentence.zh)),
      RECALLED.phrases,
    ),
    characters: pick(
      [...charactersOf(words.map(({ word }) => word))].filter(([char]) => characterIsDue(char)),
      RECALLED.characters,
    ),
  };
}

const countDue = (due) => due.words.length + due.phrases.length + due.characters.length;

const recallPart = (context, today) => {
  const { words, phrases, characters } = dueItems(context, today);
  const hanzi = hanziByChar(context.courses);
  return [
    ...words.map(({ word, course }, i) => recallWord(word, course, i % 2 ? 'zh' : 'fr')),
    ...phrases.map(({ sentence, course }) => readWithoutPinyin(sentence, course)),
    ...characters.map(([char, word]) =>
      writeCharacter(char, word, false, { hanzi: hanzi.get(char) }),
    ),
  ];
};

function learnPart(course, number, context) {
  const { known: shown, sentences, words, alreadyKnown } = portion(course, number);
  const shownWords = shown.sentences.flatMap((sentence) => glossOf(sentence, shown));
  return [
    ...sentences.map((sentence, i) =>
      teachSentence(sentence, course, `Le texte · phrase ${i + 1} sur ${sentences.length}`),
    ),
    ...wordsLesson(words, alreadyKnown, course, { ...context, shownWords }),
  ];
}

const practise = (sentences, course) => [
  ...shuffle(sentences).map((sentence) => readWithoutPinyin(sentence, course)),
  ...draw(shortSentences(sentences, course), SENTENCES_TO_BUILD).map((s) =>
    orderSentence(s, course),
  ),
  ...draw(sentences, SENTENCES_TO_HEAR).map((sentence) => hearSentence(sentence, course)),
];

function understandPart(course, number, context) {
  const today = portion(course, number);
  const grammarContext = { ...context, courses: [today.known] };
  return [
    ...today.grammar.flatMap((point) => grammarPoint(point, today.known, grammarContext)),
    ...practise(today.sentences, today.known),
    ...today.exercises.map((exercise) => bookExercise(exercise, today.known)),
  ];
}

/** Plus rien de nouveau : on relit les phrases les moins bien comprises. */
function rereadPart(context) {
  const { progress } = context;
  const level = ({ sentence }) => progress.phrases[sentence.zh]?.l ?? 0;
  return shuffle(
    known(context).flatMap((course) => course.sentences.map((sentence) => ({ sentence, course }))),
  )
    .sort((a, b) => level(a) - level(b))
    .slice(0, SENTENCES_PER_DAY)
    .flatMap(({ sentence, course }) => [
      readWithoutPinyin(sentence, course),
      ...shortSentences([sentence], course).map((short) => orderSentence(short, course)),
    ]);
}

/* ---------- Séance ---------- */

const plural = (count, one, many) => `${count} ${count > 1 ? many : one}`;

const isStarted = (progress) => (course) => learntPortions(progress, course) > 0;

/** Le cours appris en dernier. Ce n'est pas toujours le plus grand numéro : on peut revenir en arrière. */
const latestCourse = ({ courses, progress }) =>
  courses.find(({ id }) => id === progress.studied?.id) ?? courses.findLast(isStarted(progress));

/**
 * Le cours qui apporte du nouveau aujourd'hui. On finit d'abord celui qui est commencé, même si
 * une leçon plus petite vient d'être ajoutée. Ensuite, la plus petite pas encore faite. Une leçon ne commence que si tous les
 * caractères des précédentes ont été écrits au moins une fois : sinon, on consolide.
 */
function courseToLearn({ courses, progress }) {
  const unfinished = courses.filter((c) => learntPortions(progress, c) < portionCount(c));
  const started = unfinished.filter(isStarted(progress));
  if (started.length) return started.find(({ id }) => id === progress.studied?.id) ?? started[0];
  const [course] = unfinished;
  const words = known({ courses, progress }).flatMap((c) => c.words);
  const isWritten = (char) => Boolean(progress.hz[char]);
  return [...charactersOf(words).keys()].every(isWritten) ? course : undefined;
}

/** Où en est la séance. `count` augmente toujours : quatre étapes font une séance. */
function position(progress, dueCount, today) {
  const count = progress.daily[today] ?? 0;
  const index = count % PARTS.length;
  return { count, index: index === 0 && dueCount === 0 ? 1 : index };
}

/**
 * @param {import('./exercises.js').Context} context  seulement les cours du livre
 * @returns {null | { course: Course, isNew: boolean, hasMore: boolean, day: number, days: number, isResting: boolean, parts: object[], next: DailyStep }}
 */
export function dailyPlan(context, today = dayKey()) {
  const { courses, progress } = context;
  if (!courses.length) return null;
  const due = countDue(dueItems({ ...context, courses: known(context) }, today));
  const { count, index } = position(progress, due, today);
  const isLearning = index <= 1;

  const unfinished = courseToLearn(context);
  const latest = latestCourse(context);
  const isNew = isLearning ? Boolean(unfinished) : true;
  const course = (isLearning && unfinished) || latest;
  const learnt = learntPortions(progress, course);
  const day = isLearning && isNew ? learnt + 1 : learnt;
  const { sentences, words, exercises } = portion(course, day);

  const details = {
    recall: due ? `${plural(due, 'élément', 'éléments')} à revoir` : 'Rien à revoir aujourd’hui',
    learn: isNew
      ? `${plural(sentences.length, 'phrase', 'phrases')}, ${plural(words.length, 'mot nouveau', 'mots nouveaux')}`
      : 'Relire les phrases les plus difficiles',
    understand: exercises.length
      ? `Lecture, ${plural(exercises.length, 'exercice', 'exercices')} du livre`
      : 'Grammaire, lecture sans pinyin',
    write: `${CHARACTERS_PER_DAY} caractères, puis de mémoire`,
  };
  return {
    course,
    isNew,
    hasMore: courses.some((c) => learntPortions(progress, c) < portionCount(c)),
    day,
    days: portionCount(course),
    isResting: count > 0 && count % PARTS.length === 0,
    parts: PARTS.map((part, i) => ({
      ...part,
      detail: details[part.id],
      state: i < index ? 'done' : i === index ? 'next' : 'later',
    })),
    next: {
      part: PARTS[index].id,
      courseId: course.id,
      learnt: day,
      day: today,
      count: count - (count % PARTS.length) + index + 1,
    },
  };
}

/** Les exercices de l'étape à faire. @param {DailyStep} step */
export function buildDailyPart({ part, courseId, learnt, day }, context) {
  const course = context.courses.find(({ id }) => id === courseId);
  const learntContext = { ...context, courses: known(context) };
  const isNew = learnt > learntPortions(context.progress, course);
  switch (part) {
    case 'recall':
      return recallPart(learntContext, day);
    case 'learn':
      return isNew ? learnPart(course, learnt, context) : rereadPart(context);
    case 'understand':
      return understandPart(course, learnt, context);
    case 'write':
      return writingLesson(
        learntContext.courses.flatMap(({ words }) => words),
        context,
        CHARACTERS_PER_DAY,
      );
    default:
      throw new Error(`Étape inconnue : ${part}`);
  }
}

/** Enregistre une étape finie. Un cours appris en entier ouvre ses leçons du parcours. */
export function completeDailyPart(progress, { part, courseId, learnt, day, count }, courses) {
  progress.daily[day] = Math.max(progress.daily[day] ?? 0, count);
  if (part !== 'learn') return;
  progress.learnt[courseId] = Math.max(progress.learnt[courseId] ?? 0, learnt);
  progress.studied = { id: courseId, t: Date.now() };
  const course = courses.find(({ id }) => id === courseId);
  if (!course || learnt < portionCount(course)) return;
  for (const number of [LESSON.DISCOVER, LESSON.WORDS_1, LESSON.WORDS_2]) {
    const id = stepId(courseId, number);
    if (!progress.done[id]) completeStep(progress, id);
  }
}

/* ---------- Maîtrise ---------- */

/** Part maîtrisée, de 0 à 1. Il faut réussir plusieurs jours différents pour arriver à 1. */
function strength(memories, keys) {
  if (!keys.length) return 0;
  const levels = keys.map((key) => Math.min(ACQUIRED_LEVEL, memories[key]?.l ?? 0));
  return levels.reduce((sum, level) => sum + level, 0) / (ACQUIRED_LEVEL * keys.length);
}

/** @returns {{ read: number, understand: number, write: number }} */
export const mastery = (progress, { words, sentences }) => ({
  read: strength(
    progress.words,
    words.map(({ zh }) => zh),
  ),
  understand: strength(
    progress.phrases,
    sentences.map(({ zh }) => zh),
  ),
  write: strength(progress.hz, [...charactersOf(words).keys()]),
});

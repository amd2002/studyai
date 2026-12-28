import { toEntries, toEntry, text } from './entries.js';
import { compact, matchPairs, wordIn, wordToFrench } from './exercises.js';
import { isDue } from './progress.js';
import { shuffle } from './random.js';
import { findSubject } from './subjects.js';
import { hasClearTones, toneVariants } from './tones.js';

/**
 * Le résumé du prof : pour chaque leçon d'un livre, ses mots et sa grammaire, sans les textes.
 * Il se joue par parties de 5 mots, à part du parcours.
 *
 * @typedef {import('./course.js').Entry} Entry
 * @typedef {Entry & { gap: string, wrong: { zh: string, py: string }[] }} DigestExample
 *   gap : le mot à retrouver dans la phrase. wrong : les mauvaises réponses.
 * @typedef {{ pattern: string, py: string, fr: string, examples: DigestExample[] }} DigestPoint
 * @typedef {{ number: number, title: Entry, words: Entry[], grammar: DigestPoint[] }} DigestLesson
 * @typedef {{ kind: 'digest', id: string, subject: string, lessons: DigestLesson[] }} Digest
 */

const DIGEST = 'digest';
const ROUND_WORDS = 5;
const PINYIN_QUESTIONS = 2;
const WRONG_ANSWERS = 2;

/* ---------- Lecture d'un document ---------- */

function toExample(value) {
  const wrong = (Array.isArray(value?.wrong) ? value.wrong : [])
    .map((option) => ({ zh: text(option?.zh), py: text(option?.py) }))
    .filter(({ zh, py }) => zh && py);
  return { ...toEntry(value), gap: text(value?.gap), wrong };
}

const isPlayable = ({ zh, gap, wrong }) =>
  gap && zh.includes(gap) && wrong.length >= WRONG_ANSWERS && !wrong.some((o) => o.zh === gap);

const toPoint = (value) => ({
  pattern: text(value?.pattern),
  py: text(value?.py),
  fr: text(value?.fr),
  examples: toEntries(value?.examples, toExample).filter(isPlayable),
});

const toLesson = (value) => ({
  number: Number(value?.number),
  title: toEntry(value?.title),
  words: toEntries(value?.words),
  grammar: (Array.isArray(value?.grammar) ? value.grammar : [])
    .map(toPoint)
    .filter(({ pattern, fr, examples }) => pattern && fr && examples.length),
});

export const isDigest = (document) => document?.kind === DIGEST;

/** @returns {Digest | null} null si aucune leçon n'est jouable */
export function parseDigest(raw, id) {
  const lessons = (Array.isArray(raw?.lessons) ? raw.lessons : [])
    .map(toLesson)
    .filter(
      ({ number, title, words }) =>
        Number.isInteger(number) && title.zh && words.length >= ROUND_WORDS,
    );
  if (!id || !lessons.length) return null;
  return { kind: DIGEST, id, subject: findSubject(raw.subject).id, lessons };
}

export const findLesson = (digest, number) =>
  digest?.lessons.find((lesson) => lesson.number === number);

/* ---------- Une partie ---------- */

const isKnown = (memory) => (memory?.l ?? 0) > 0;

export const countKnown = ({ words }, progress) =>
  words.filter(({ zh }) => isKnown(progress.words[zh])).length;

/** D'abord ce qui a été raté, puis le nouveau, puis ce qui est à revoir ; à égalité, le plus ancien. */
function byNeed(memoryOf) {
  const rank = (memory) => {
    if (!memory) return 1;
    if (!isKnown(memory)) return 0;
    return isDue(memory) ? 2 : 2 + memory.l;
  };
  return (a, b) => {
    const [first, second] = [memoryOf(a), memoryOf(b)];
    return rank(first) - rank(second) || (first?.t ?? 0) - (second?.t ?? 0);
  };
}

const roundWords = ({ words }, progress) =>
  words.toSorted(byNeed(({ zh }) => progress.words[zh])).slice(0, ROUND_WORDS);

const examplesOf = ({ grammar }) =>
  grammar.flatMap((point) => point.examples.map((example) => ({ point, example })));

/** Une partie va vite : toucher une réponse la valide, et une erreur revient sans sa fiche. */
const quick = (question) => ({ ...question, checksOnTap: true, refresher: undefined });

/** Lire un mot, ou l'entendre, puis choisir son sens. */
function meaning(word, course, context, isHeard) {
  const reading = wordToFrench(word, course, context);
  if (!isHeard) return reading;
  const { prompt, stimulus } = reading;
  return {
    ...reading,
    prompt: 'Écoute. Que veut dire ce mot ?',
    stimulus: { listen: word },
    withoutSound: { prompt, stimulus },
  };
}

const canAskPinyin = (word) => hasClearTones(word) && toneVariants(word.py).length >= WRONG_ANSWERS;

function pinyinQuestion(word) {
  const wrong = shuffle(toneVariants(word.py)).slice(0, WRONG_ANSWERS);
  return {
    kind: 'choice',
    prompt: 'Quel est le bon pinyin ?',
    stimulus: { centered: { zh: word.zh, fr: word.fr } },
    options: shuffle([word.py, ...wrong]).map((py) => ({ zh: py, py })),
    optionsIn: 'pinyin',
    answer: word.py,
    reveal: word,
    practises: word.zh,
  };
}

/** Une seule question par mot : son sens, lu ou entendu, ou ses tons. */
function wordQuestions(words, course, context, canListen) {
  const forPinyin = shuffle(words.filter(canAskPinyin)).slice(0, PINYIN_QUESTIONS);
  const forMeaning = shuffle(words.filter((word) => !forPinyin.includes(word)));
  return [
    ...forMeaning.map((word, i) => meaning(word, course, context, canListen && i % 2 === 1)),
    ...forPinyin.map(pinyinQuestion),
  ];
}

const grammarCard = ({ point: { pattern, py, fr }, example }) => ({
  kind: 'grammar',
  point: { pattern, py, fr },
  sentence: example,
});

const gapQuestion = ({ example }) => ({
  kind: 'choice',
  prompt: 'Quel mot manque ?',
  stimulus: { centered: { sentence: example, gap: example.gap, fr: example.fr } },
  options: shuffle([wordIn(example, example.gap), ...example.wrong.slice(0, WRONG_ANSWERS)]),
  optionsIn: 'gap',
  answer: example.gap,
  reveal: { zh: example.zh, py: example.py, fr: example.fr },
  understands: example.zh,
});

/**
 * Une partie : 5 mots montrés, des paires, une question par mot, puis une règle et son trou.
 * On ne demande jamais un mot ni une règle qui n'ont pas été montrés juste avant.
 * @param {DigestLesson} lesson
 * @param {{ progress: import('./progress.js').Progress, canListen: boolean }} context
 */
export function buildRound(lesson, { progress, canListen }) {
  const words = roundWords(lesson, progress);
  const examples = examplesOf(lesson);
  const course = { words, sentences: examples.map(({ example }) => example) };
  const context = { courses: [], knownWords: words };
  const [rule] = examples.toSorted(byNeed(({ example }) => progress.phrases[example.zh]));
  return compact([
    { kind: 'preview', prompt: `Regarde ces ${words.length} mots`, words },
    matchPairs(words),
    ...wordQuestions(words, course, context, canListen).map(quick),
    rule && grammarCard(rule),
    rule && quick(gapQuestion(rule)),
  ]);
}

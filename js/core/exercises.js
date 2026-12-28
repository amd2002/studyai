import { blocksOf, glossOf } from './gloss.js';
import { assemble, hanziByChar, strokesOfFirstPart, tellStory } from './hanzi.js';
import { LESSON } from './path.js';
import { isDue } from './progress.js';
import { draw, shuffle, uniqueBy } from './random.js';
import { findTokens, isHan, tokenize } from './tokenizer.js';

/**
 * Fabrique les exercices. Un exercice est un objet simple (sérialisable), sans affichage.
 *
 * @typedef {import('./course.js').Course} Course
 * @typedef {import('./course.js').Entry} Entry
 * @typedef {{ courses: Course[], progress: import('./progress.js').Progress, canListen: boolean, knownWords?: Entry[], shownWords?: Entry[] }} Context
 *   knownWords : si présent, les choix proposés se limitent à ces mots, déjà appris.
 *   shownWords : mots vus dans le mot à mot, pour compléter les choix au tout début.
 */

const OPTIONS = 4;
const MINIMUM_KNOWN = 3;
const WORDS_TAUGHT_TOGETHER = 3;
const RECALLS = 4;
const GAPS = 2;
const PAIRS = 5;
const MAX_WORDS_TO_ORDER = 9;
/** Peu de mots à l'écran : on ajoute des intrus seulement s'il reste de la place. */
const MAX_CHIPS = 9;
const EXTRA_CHIPS = 3;
const OLD_WORDS_PER_LESSON = 2;
const REVIEW_LENGTH = 12;
const BOOK_EXERCISES = 10;
const COPIED_TOGETHER = 4;
const NOTE_WORDS = 6;
const NOTE_SENTENCES = 2;
export const CHARACTERS_PER_LESSON = 5;
/** La dernière copie se fait dans une case vide, le modèle à côté. */
export const LAST_COPY = 3;
const LEVEL_WITHOUT_MODEL = 2;

/* ---------- Briques ----------
 * `withoutSound` : ce qu'un exercice d'écoute demande à la place quand le son est coupé. */

/** Quatre choix sans ambiguïté : ni deux fois le même chinois, ni deux fois le même sens. */
function optionsFor(answer, ...pools) {
  const candidates = pools.flatMap((pool) => shuffle(pool));
  const distinct = uniqueBy(
    uniqueBy([answer, ...candidates], (e) => e.zh),
    (e) => e.fr,
  );
  return shuffle(distinct.slice(0, OPTIONS));
}

const allWords = (courses) => courses.flatMap((course) => course.words);

/** Les autres choix possibles pour un mot : d'abord ce qui est appris, puis ce qui a été vu. */
function wordOptions(word, course, { courses, knownWords = [], shownWords = [] }) {
  if (knownWords.length >= MINIMUM_KNOWN) return optionsFor(word, knownWords);
  const shown = optionsFor(word, knownWords, shownWords);
  if (shown.length >= MINIMUM_KNOWN) return shown;
  return optionsFor(word, course.words, allWords(courses));
}

/* Les fiches « learn » montrent, sans rien demander. */

export const teachSentence = (sentence, course, label) => ({
  kind: 'learn',
  label,
  item: sentence,
  gloss: glossOf(sentence, course),
});

const teachWord = (word, course, label = 'On revoit ce mot') => ({
  kind: 'learn',
  label,
  item: word,
  example: course.sentences.find((sentence) => sentence.zh.includes(word.zh)),
});

const choice = (fields) => ({ kind: 'choice', ...fields });

export const wordToFrench = (word, course, context) =>
  choice({
    prompt: 'Que veut dire ce mot ?',
    stimulus: { word },
    options: wordOptions(word, course, context),
    optionsIn: 'fr',
    answer: word.zh,
    reveal: word,
    practises: word.zh,
    refresher: teachWord(word, course),
  });

const frenchToWord = (word, course, context) =>
  choice({
    prompt: `Comment dit-on « ${word.fr} » ?`,
    stimulus: {},
    options: wordOptions(word, course, context),
    optionsIn: 'zh',
    answer: word.zh,
    reveal: word,
    practises: word.zh,
    refresher: teachWord(word, course),
  });

const hearWord = (word, course, context) => ({
  ...wordToFrench(word, course, context),
  prompt: 'Quel mot entends-tu ?',
  stimulus: { listen: word },
  optionsIn: 'characters',
  withoutSound: { prompt: 'Quel mot se lit ainsi ?', stimulus: { pinyin: word.py } },
});

export const sentenceToFrench = (sentence, course) =>
  choice({
    prompt: 'Que veut dire cette phrase ?',
    stimulus: { sentence },
    options: optionsFor(sentence, course.sentences),
    optionsIn: 'fr',
    answer: sentence.zh,
    reveal: sentence,
    understands: sentence.zh,
    refresher: teachSentence(sentence, course, 'On relit cette phrase'),
  });

/** Lire vraiment : le pinyin est caché, un bouton le montre. */
export const readWithoutPinyin = (sentence, course) => ({
  ...sentenceToFrench(sentence, course),
  prompt: 'Lis sans le pinyin. Que veut dire la phrase ?',
  stimulus: { sentence, hidesPinyin: true },
});

/** Chercher la réponse dans sa tête, la voir, puis dire si on savait. `from` : ce qui est montré. */
export const recallWord = (word, course, from) => ({
  kind: 'recall',
  prompt: from === 'fr' ? 'Dis ce mot en chinois, de mémoire' : 'Lis ce mot et donne son sens',
  from,
  reveal: word,
  practises: word.zh,
  refresher: teachWord(word, course),
});

export const hearSentence = (sentence, course) => ({
  ...sentenceToFrench(sentence, course),
  prompt: 'Écoute. Que veut dire la phrase ?',
  stimulus: { listen: sentence },
  withoutSound: { prompt: 'Lis. Que veut dire la phrase ?', stimulus: { sentence } },
});

export function orderSentence(sentence, course, { listen = false } = {}) {
  const words = blocksOf(sentence, course);
  const extraCount = Math.min(EXTRA_CHIPS, Math.max(0, MAX_CHIPS - words.length));
  const used = new Set(words.map((word) => word.zh));
  const others = uniqueBy(
    shuffle(course.sentences.flatMap((other) => blocksOf(other, course))),
    (word) => word.zh,
  );
  const extras = others.filter((word) => !used.has(word.zh)).slice(0, extraCount);
  const translation = { prompt: 'Traduis en chinois', stimulus: { fr: sentence.fr } };
  return {
    kind: 'order',
    ...(listen
      ? {
          prompt: 'Écoute et remets la phrase en ordre',
          stimulus: { listen: sentence },
          withoutSound: translation,
        }
      : translation),
    chips: shuffle([...words, ...extras]).map(({ zh, py }) => ({ zh, py })),
    answer: words.map((word) => word.zh).join(''),
    blocks: words.map((word) => word.zh),
    alsoCorrect: sentence.also ?? [],
    hints: shuffle(glossOf(sentence, course)),
    reveal: sentence,
  };
}

/** null si le mot à cacher ne correspond pas à un découpage propre de la phrase. */
function fillGap(sentence, answer, options, extra = {}) {
  if (!findTokens(tokenize(sentence), answer).size) return null;
  return choice({
    prompt: 'Complète la phrase',
    stimulus: { sentence, gap: answer, fr: sentence.fr },
    options,
    optionsIn: 'zh',
    answer,
    reveal: sentence,
    ...extra,
  });
}

function fillWord(word, course, context) {
  const options = wordOptions(word, course, context);
  const extra = { practises: word.zh, refresher: teachWord(word, course) };
  for (const sentence of shuffle(course.sentences)) {
    const exercise = sentence.zh.includes(word.zh) && fillGap(sentence, word.zh, options, extra);
    if (exercise) return exercise;
  }
  return null;
}

export function matchPairs(words) {
  const chosen = uniqueBy(shuffle(words), (word) => word.fr).slice(0, PAIRS);
  return {
    kind: 'pairs',
    prompt: 'Associe les paires',
    left: shuffle(chosen),
    right: shuffle(chosen),
  };
}

/** `startAt` : nombre de traits déjà écrits, quand il ne reste qu'à finir le caractère. */
export const writeCharacter = (char, word, withModel, { hanzi, startAt = 0 } = {}) => ({
  kind: 'write',
  prompt: startAt
    ? 'Finis le caractère'
    : withModel
      ? 'Apprends à écrire ce caractère'
      : 'Écris-le de mémoire',
  char,
  withModel,
  startAt,
  reveal: word,
  ...(hanzi && { refresher: tellStory(hanzi) }),
});

/** Première rencontre : l'histoire et le puzzle s'il y en a, puis le tracé avec le modèle. */
function meetCharacter(char, word, hanzi, allHanzi) {
  if (!hanzi) return [writeCharacter(char, word, true)];
  const startAt = strokesOfFirstPart(hanzi);
  return [
    tellStory(hanzi),
    assemble(hanzi, allHanzi),
    writeCharacter(char, word, true, { hanzi, startAt }),
  ];
}

const isShort = (sentence, course) => blocksOf(sentence, course).length <= MAX_WORDS_TO_ORDER;

/** Les phrases assez courtes pour être remises en ordre sur un téléphone. */
export const shortSentences = (sentences, course) =>
  sentences.filter((sentence) => isShort(sentence, course));

/** Alterne les façons de travailler un mot, pour varier la leçon. */
function wordExercise(word, course, context, index) {
  const types = [wordToFrench, frenchToWord, context.canListen ? hearWord : wordToFrench];
  return types[index % types.length](word, course, context);
}

export const compact = (list) => list.filter(Boolean);

/** Un exercice du livre : construire une phrase, ou choisir ce qui complète un dialogue. */
export function bookExercise({ type, task, solution, help, lines, options }, course) {
  if (type === 'build') {
    const exercise = orderSentence(solution, {
      ...course,
      glossary: [...course.glossary, ...help],
    });
    return { ...exercise, prompt: task, stimulus: { ...exercise.stimulus, help } };
  }
  return choice({
    prompt: task,
    stimulus: { lines, help },
    options: shuffle(options),
    optionsIn: 'book',
    answer: options[0].zh,
    reveal: solution,
  });
}

/* ---------- Leçons ---------- */

const discoverLesson = (course) =>
  course.sentences.map((sentence, i) =>
    teachSentence(sentence, course, `Le texte · phrase ${i + 1} sur ${course.sentences.length}`),
  );

/** Groupes de taille proche, pour ne pas finir sur un mot tout seul. */
export function splitEvenly(items, size) {
  const count = Math.max(1, Math.round(items.length / size));
  return Array.from({ length: count }, (_, i) =>
    items.slice(
      Math.round((i * items.length) / count),
      Math.round(((i + 1) * items.length) / count),
    ),
  );
}

/** Quelques mots montrés, puis demandés aussitôt ; à la fin, on mélange tout. */
export function wordsLesson(words, alreadyKnown, course, context) {
  const knownWords = [...alreadyKnown];
  const teach = (word) =>
    teachWord(word, course, `Nouveau mot · ${words.indexOf(word) + 1} sur ${words.length}`);

  const lesson = splitEvenly(words, WORDS_TAUGHT_TOGETHER).flatMap((group) => {
    knownWords.push(...group);
    const known = { ...context, knownWords: [...knownWords] };
    return [
      ...group.map(teach),
      ...shuffle(group).map((word) => wordToFrench(word, course, known)),
    ];
  });

  const known = { ...context, knownWords };
  const recall = [frenchToWord, context.canListen ? hearWord : frenchToWord];
  return compact([
    ...lesson,
    words.length > 2 && matchPairs(words),
    ...shuffle(words)
      .slice(0, RECALLS)
      .map((word, i) => recall[i % recall.length](word, course, known)),
    ...shuffle(words)
      .slice(0, GAPS)
      .map((word) => fillWord(word, course, known)),
  ]);
}

function sentencesLesson(course) {
  const short = shortSentences(course.sentences, course);
  const toRead = draw(course.sentences, 5);
  const toOrder = draw(short.length ? short : course.sentences, 5);
  return toRead.flatMap((sentence, i) => [
    sentenceToFrench(sentence, course),
    orderSentence(toOrder[i], course),
  ]);
}

/** Un mot avec le pinyin qu'il a dans cette phrase. */
export function wordIn(sentence, zh) {
  const tokens = tokenize(sentence);
  const first = Math.min(...findTokens(tokens, zh));
  let found = '';
  const syllables = [];
  for (let i = first; i < tokens.length && found.length < zh.length; i++) {
    found += tokens[i].zh;
    syllables.push(tokens[i].py);
  }
  return { zh, py: syllables.join(' ') };
}

const keywordOption = ({ keyword, sentence, fr }, course) => ({
  ...wordIn(course.sentences[sentence], keyword),
  fr,
});

/** La règle avec un exemple, puis deux exercices sur cet exemple. */
export function grammarPoint(point, course, { courses }) {
  const keywords = courses.flatMap((c) => c.grammar.map((other) => keywordOption(other, c)));
  const sentence = course.sentences[point.sentence];
  const card = { kind: 'grammar', point, sentence };
  const options = optionsFor(keywordOption(point, course), keywords, course.words);
  return compact([
    card,
    fillGap(sentence, point.keyword, options, { refresher: card }),
    isShort(sentence, course)
      ? orderSentence(sentence, course)
      : sentenceToFrench(sentence, course),
  ]);
}

function grammarLesson(course, context) {
  const points = course.grammar.flatMap((point) => grammarPoint(point, course, context));
  const practice = draw(shortSentences(course.sentences, course), 3);
  return [...points, ...practice.map((sentence) => orderSentence(sentence, course))];
}

const listeningLesson = (course, context) => [
  ...draw(course.words, 5).map((word) => hearWord(word, course, context)),
  ...draw(shortSentences(course.sentences, course), 4).map((s) =>
    orderSentence(s, course, { listen: true }),
  ),
  ...draw(course.sentences, 3).map((sentence) => hearSentence(sentence, course)),
];

/** Quelques exercices du livre à la fois, dans son ordre. */
function bookLesson(course) {
  const chosen = shuffle(course.exercises).slice(0, BOOK_EXERCISES);
  return course.exercises
    .filter((exercise) => chosen.includes(exercise))
    .map((exercise) => bookExercise(exercise, course));
}

const summaryLesson = (course, context) =>
  shuffle(
    compact([
      ...draw(course.words, 5).map((word, i) => wordExercise(word, course, context, i)),
      matchPairs(course.words),
      ...draw(shortSentences(course.sentences, course), 3).map((s) => orderSentence(s, course)),
      ...draw(course.sentences, 2).map((sentence) => hearSentence(sentence, course)),
      ...shuffle(course.words)
        .slice(0, 3)
        .map((word) => fillWord(word, course, context)),
    ]),
  );

/** @returns {Map<string, Entry>} chaque caractère, avec le premier mot où il apparaît */
export function charactersOf(words) {
  const wordByChar = new Map();
  for (const word of words) {
    for (const char of word.zh) {
      if (isHan(char) && !wordByChar.has(char)) wordByChar.set(char, word);
    }
  }
  return wordByChar;
}

/** Chaque caractère est appris, puis redemandé de mémoire un peu plus tard. */
export function writingLesson(words, { courses, progress }, count = CHARACTERS_PER_LESSON) {
  const wordByChar = charactersOf(words);
  const hanzi = hanziByChar(courses);
  /** Le plus petit d'abord : à revoir, puis nouveau, puis déjà connu. */
  const priority = (char) => {
    const memory = progress.hz[char];
    if (!memory) return hanzi.has(char) ? 1 : 1.5;
    return isDue(memory) ? 0 : 2 + memory.l;
  };
  const chars = shuffle([...wordByChar.keys()])
    .sort((a, b) => priority(a) - priority(b))
    .slice(0, count);

  const isNew = (char) => (progress.hz[char]?.l ?? 0) < LEVEL_WITHOUT_MODEL;
  const meet = (char) =>
    meetCharacter(char, wordByChar.get(char), hanzi.get(char), [...hanzi.values()]);
  const fromMemory = (char) =>
    writeCharacter(char, wordByChar.get(char), false, { hanzi: hanzi.get(char) });

  const exercises = chars.flatMap((char, i) => [
    ...(isNew(char) ? meet(char) : []),
    ...(i > 0 ? [fromMemory(chars[i - 1])] : []),
  ]);
  if (chars.length) exercises.push(fromMemory(chars.at(-1)));
  return exercises;
}

/**
 * Réviser une note de classe : quelques mots, les nouveaux d'abord, puis des phrases à construire.
 * Les mots travaillés ici reviennent ensuite dans les révisions.
 */
export function buildNoteLesson(note, context) {
  const isNew = ({ zh }) => !context.progress.words[zh];
  const chosen = [...note.words.filter(isNew), ...shuffle(note.words.filter((w) => !isNew(w)))];
  const words = chosen.slice(0, NOTE_WORDS);
  return [
    ...wordsLesson(words, [], note, context),
    ...draw(shortSentences(note.sentences, note), NOTE_SENTENCES).map((sentence) =>
      orderSentence(sentence, note),
    ),
  ];
}

/* ---------- Recopier ---------- */

/** De moins en moins d'aide. `copy` : numéro de la copie, lu par `ui/exercises/write.js`. */
const COPIES = [
  { copy: 1, prompt: 'Regarde, puis repasse sur le modèle' },
  { copy: 2, prompt: 'Encore une fois sur le modèle' },
  { copy: LAST_COPY, prompt: 'Recopie-le dans la case vide' },
];

/** Recopier au doigt n'interroge pas : le modèle reste toujours visible. Les moins recopiés d'abord. */
export function buildCopyLesson({ words }, { copied }) {
  return [...charactersOf(words)]
    .sort(([a], [b]) => (copied[a] ?? 0) - (copied[b] ?? 0))
    .slice(0, COPIED_TOGETHER)
    .flatMap(([char, word]) =>
      COPIES.map((copy) => ({ ...writeCharacter(char, word, true), ...copy })),
    );
}

/** @returns {{ done: number, total: number }} caractères du cours recopiés au moins une fois */
export function copyCount({ words }, { copied }) {
  const chars = [...charactersOf(words).keys()];
  return { done: chars.filter((char) => copied[char]).length, total: chars.length };
}

/* ---------- Révision des mots déjà vus ---------- */

/** Mots déjà travaillés : d'abord ceux à revoir aujourd'hui, puis les plus fragiles. */
function seenWords({ courses, progress }, isExcluded = () => false) {
  const items = courses.flatMap((course) => course.words.map((word) => ({ word, course })));
  const seen = uniqueBy(items, ({ word }) => word.zh).filter(
    ({ word }) => progress.words[word.zh] && !isExcluded(word),
  );
  const rank = ({ word }) => {
    const memory = progress.words[word.zh];
    return isDue(memory) ? -1 : memory.l;
  };
  return shuffle(seen).sort((a, b) => rank(a) - rank(b));
}

/** Finit la leçon par quelques mots des anciens cours. */
function withOldWords(exercises, course, context) {
  const own = new Set(course.words.map((word) => word.zh));
  const old = seenWords(context, (word) => own.has(word.zh)).slice(0, OLD_WORDS_PER_LESSON);
  return [
    ...exercises,
    ...old.map((item, i) => ({
      ...wordExercise(item.word, item.course, context, i),
      fromOldCourse: true,
    })),
  ];
}

/** @param {Context} context */
export function buildLesson(course, number, context) {
  const half = Math.ceil(course.words.length / 2);
  switch (number) {
    case LESSON.DISCOVER:
      return discoverLesson(course);
    case LESSON.WORDS_1:
      return withOldWords(
        wordsLesson(course.words.slice(0, half), [], course, context),
        course,
        context,
      );
    case LESSON.WORDS_2:
      return withOldWords(
        wordsLesson(course.words.slice(half), course.words.slice(0, half), course, context),
        course,
        context,
      );
    case LESSON.SENTENCES:
      return withOldWords(sentencesLesson(course), course, context);
    case LESSON.GRAMMAR:
      return withOldWords(grammarLesson(course, context), course, context);
    case LESSON.LISTENING:
      return withOldWords(listeningLesson(course, context), course, context);
    case LESSON.SUMMARY:
      return withOldWords(summaryLesson(course, context), course, context);
    case LESSON.WRITING:
      return writingLesson(course.words, context);
    case LESSON.BOOK:
      return bookLesson(course);
    default:
      throw new Error(`Leçon inconnue : ${number}`);
  }
}

/** @param {Context} context */
export function buildReview(context) {
  const items = seenWords(context).slice(0, REVIEW_LENGTH);
  const exercises = items.map(({ word, course }, i) => {
    const gap = i % 4 === 3 ? fillWord(word, course, context) : null;
    return gap ?? wordExercise(word, course, context, i);
  });
  if (items.length >= PAIRS) exercises.splice(5, 0, matchPairs(items.map((item) => item.word)));
  return exercises;
}

import { uniqueBy } from './random.js';

/**
 * Fin de leçon : les mots à écrire sur un vrai cahier, et combien de fois.
 * Plus un mot est fragile, plus il revient.
 */
const WORDS = 4;
const TIMES = { missed: 5, fragile: 3, known: 1 };
const KNOWN_LEVEL = 2;

const shownIn = ({ reveal, item, left = [] }) => [reveal, item, ...left].filter(Boolean);

function timesFor(word, missed, { words }) {
  if (missed.has(word.zh)) return TIMES.missed;
  return (words[word.zh]?.l ?? 0) < KNOWN_LEVEL ? TIMES.fragile : TIMES.known;
}

/**
 * @param {object[]} exercises  ceux de la leçon finie ; un exercice raté y revient avec `isRetry`
 * @param {import('./course.js').Word[]} words  les mots des cours
 * @returns {{ word: import('./course.js').Word, times: number }[]} rien qui n'ait été montré
 */
export function paperHomework(exercises, words, progress) {
  const shown = exercises.flatMap(shownIn).map(({ zh }) => zh);
  const asked = new Set(shown);
  const missed = new Set(
    exercises
      .filter(({ isRetry }) => isRetry)
      .flatMap((exercise) => shownIn(exercise).map(({ zh }) => zh)),
  );
  // Une leçon de phrases ne montre aucun mot seul : on prend alors ceux de ses phrases.
  const alone = words.filter(({ zh }) => asked.has(zh));
  const studied = alone.length
    ? alone
    : words.filter(({ zh }) => shown.some((text) => text.includes(zh)));
  return uniqueBy(studied, ({ zh }) => zh)
    .map((word) => ({ word, times: timesFor(word, missed, progress) }))
    .sort((a, b) => b.times - a.times)
    .slice(0, WORDS);
}

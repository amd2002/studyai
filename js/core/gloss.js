import { uniqueBy } from './random.js';
import { wordsOf } from './tokenizer.js';

/** Nombre de mots de la phrase couverts par `zh` à partir de `start` ; 0 s'il n'y est pas. */
function matchLength(tokens, start, zh) {
  let text = '';
  for (let end = start; end < tokens.length && text.length < zh.length; end++) {
    text += tokens[end].zh;
    if (text === zh) return end - start + 1;
  }
  return 0;
}

/**
 * Découpe la phrase en mots du cours. Les mots du cours passent avant le glossaire, et 回国
 * passe avant 回. Un mot inconnu du cours reste seul, sans `entry`.
 */
function segmentsOf(sentence, { words, glossary }) {
  const tokens = wordsOf(sentence);
  const entries = [...words, ...glossary].sort((a, b) => b.zh.length - a.zh.length);
  const segments = [];
  let position = 0;
  while (position < tokens.length) {
    const entry = entries.find(({ zh }) => matchLength(tokens, position, zh));
    const size = entry ? matchLength(tokens, position, entry.zh) : 1;
    segments.push({ entry, tokens: tokens.slice(position, position + size) });
    position += size;
  }
  return segments;
}

/**
 * Le mot à mot d'une phrase, dans l'ordre. Un mot sans traduction connue est laissé de côté.
 *
 * @param {import('./course.js').Entry} sentence
 * @param {import('./course.js').Course} course
 * @returns {import('./course.js').Entry[]}
 */
export function glossOf(sentence, course) {
  const entries = segmentsOf(sentence, course).flatMap(({ entry }) => entry ?? []);
  return uniqueBy(entries, ({ zh }) => zh);
}

/**
 * Les blocs à placer pour construire la phrase : 进门 plutôt que 进 et 门.
 * Le pinyin est celui de la phrase, avec ses changements de ton.
 * @returns {{ zh: string, py: string }[]}
 */
export const blocksOf = (sentence, course) =>
  segmentsOf(sentence, course).map(({ tokens }) => ({
    zh: tokens.map(({ zh }) => zh).join(''),
    py: tokens.map(({ py }) => py).join(' '),
  }));

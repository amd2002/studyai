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
 * Le mot à mot d'une phrase, dans l'ordre. Les mots du cours passent avant le glossaire,
 * et 回国 passe avant 回. Un mot sans traduction connue est laissé de côté.
 *
 * @param {import('./course.js').Entry} sentence
 * @param {import('./course.js').Course} course
 * @returns {import('./course.js').Entry[]}
 */
export function glossOf(sentence, { words, glossary }) {
  const tokens = wordsOf(sentence);
  const entries = [...words, ...glossary].sort((a, b) => b.zh.length - a.zh.length);
  const found = [];
  let position = 0;
  while (position < tokens.length) {
    const entry = entries.find(({ zh }) => matchLength(tokens, position, zh));
    if (entry) found.push(entry);
    position += entry ? matchLength(tokens, position, entry.zh) : 1;
  }
  return uniqueBy(found, ({ zh }) => zh);
}

import { shuffle, uniqueBy } from './random.js';

/**
 * Apprendre un caractère par ses morceaux : son histoire, un puzzle, puis la fin à écrire.
 *
 * @typedef {import('./course.js').Entry & { strokes: number[] }} Part  strokes : numéros de ses traits
 * @typedef {{ char: string, py: string, fr: string, story: string, isTrick: boolean, parts: Part[] }} Hanzi
 *   isTrick : l'histoire est une astuce pour retenir, pas l'origine du caractère.
 */

const PUZZLE_PIECES = 6;

/** @returns {Map<string, Hanzi>} */
export const hanziByChar = (courses) =>
  new Map(courses.flatMap((course) => course.hanzi).map((hanzi) => [hanzi.char, hanzi]));

export const tellStory = (hanzi) => ({
  kind: 'story',
  label: `Le caractère ${hanzi.char}`,
  hanzi,
});

/** Les pièces en trop viennent des autres caractères du cours. */
export function assemble(hanzi, allHanzi) {
  const own = hanzi.parts.map(({ zh }) => zh);
  const others = uniqueBy(
    shuffle(allHanzi.flatMap(({ parts }) => parts)).filter(({ zh }) => !own.includes(zh)),
    ({ zh }) => zh,
  );
  const pieces = [...hanzi.parts, ...others].slice(0, PUZZLE_PIECES);
  return {
    kind: 'assemble',
    prompt: `Construis « ${hanzi.py} »`,
    meaning: hanzi.fr,
    pieces: shuffle(pieces).map(({ zh, py }) => ({ zh, py })),
    answer: own,
    reveal: { zh: hanzi.char, py: hanzi.py, fr: hanzi.fr, note: hanzi.story },
    refresher: tellStory(hanzi),
  };
}

/** Nombre de traits du premier morceau, s'il s'écrit d'un seul tenant ; sinon 0. */
export function strokesOfFirstPart({ parts }) {
  const [{ strokes }] = parts;
  return strokes.every((stroke, i) => stroke === i) ? strokes.length : 0;
}

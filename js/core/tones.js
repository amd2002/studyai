import { isHan } from './tokenizer.js';

/** Fabrique de faux pinyins qui ne diffèrent que par un ton. */
const TONES = ['\u0304', '\u0301', '\u030c', '\u0300'];
const [, SECOND, THIRD] = TONES;
/** Leur ton change selon le mot suivant : un « faux » pinyin pourrait être juste. */
const CHANGING = /[一不]/;

/** Deux troisièmes tons de suite : le premier se dit comme un deuxième, donc on évite ce piège. */
const isFair = (from, to) => from !== to && !(from === THIRD && to === SECOND);

/** @returns {string[]} le même pinyin avec un seul ton changé, dans tous les cas possibles */
export function toneVariants(py) {
  const letters = [...py.normalize('NFD')];
  return letters.flatMap((letter, i) =>
    TONES.includes(letter)
      ? TONES.filter((tone) => isFair(letter, tone)).map((tone) =>
          letters.with(i, tone).join('').normalize('NFC'),
        )
      : [],
  );
}

export const hasClearTones = ({ zh }) => [...zh].every(isHan) && !CHANGING.test(zh);

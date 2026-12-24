/**
 * Découpe une phrase chinoise en mots grâce aux espaces de son pinyin.
 * Le chinois n'a pas d'espaces, mais le pinyin en a : on compte les syllabes
 * de chaque mot pinyin et on prend autant de caractères.
 *
 * @typedef {{ zh: string, py: string, isPunctuation: boolean }} Token
 */

const HAN = /[\u3400-\u9fff]/;
const cache = new Map();

export const isHan = (char) => HAN.test(char);

/** « nǎr » compte 2 caractères (哪儿), « ér » un seul. */
export function countSyllables(pinyinWord) {
  const base = pinyinWord.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const vowelGroups = base.match(/[aeiou]+/g)?.length ?? 0;
  const hasErhua = /[^e]r$/.test(base);
  return vowelGroups + (hasErhua ? 1 : 0);
}

const SYLLABLE =
  /(?:zh|ch|sh|[bcdfghjklmnpqrstwxyz])?(?:[aeiou]\p{M}*)+(?:ng(?![aeiou])|n(?![aeiou])|r(?![aeiou]))?/giu;

/**
 * Le pinyin de chaque caractère d'un mot : 航班 donne « háng » et « bān ».
 * null si le compte n'y est pas (一下儿, yíxiàr) : mieux vaut alors montrer le mot entier.
 */
export function syllablesOf({ zh, py }) {
  const syllables = py.normalize('NFD').match(SYLLABLE) ?? [];
  if (syllables.length !== zh.length) return null;
  return syllables.map((syllable) => syllable.normalize('NFC'));
}

function alignWithPinyin(chars, pinyinWords) {
  const counts = pinyinWords.map(countSyllables);
  const total = counts.reduce((sum, n) => sum + n, 0);
  const onlyHanOrPunctuation = chars.every((c) => isHan(c) || !/[\p{L}\p{N}]/u.test(c));
  if (total !== chars.filter(isHan).length || !onlyHanOrPunctuation) return null;

  const tokens = [];
  let position = 0;
  const takePunctuation = () => {
    while (position < chars.length && !isHan(chars[position])) {
      tokens.push({ zh: chars[position++], py: '', isPunctuation: true });
    }
  };
  pinyinWords.forEach((py, index) => {
    takePunctuation();
    let zh = '';
    while (zh.length < counts[index]) {
      const char = chars[position++];
      if (isHan(char)) zh += char;
    }
    tokens.push({ zh, py: py.toLowerCase(), isPunctuation: false });
  });
  takePunctuation();
  return tokens;
}

/** Secours si le pinyin ne correspond pas : découpage du navigateur, sans pinyin. */
function segmentWithoutPinyin(text) {
  const segments = globalThis.Intl?.Segmenter
    ? [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map((s) => s.segment)
    : [...text];
  return segments.map((zh) => ({ zh, py: '', isPunctuation: !/[\p{L}\p{N}]/u.test(zh) }));
}

/** @returns {Token[]} */
export function tokenize({ zh, py }) {
  const key = `${zh}|${py}`;
  if (!cache.has(key)) {
    const pinyinWords = py
      .replace(/[^\p{L}\p{M}'’ ]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);
    cache.set(key, alignWithPinyin([...zh], pinyinWords) ?? segmentWithoutPinyin(zh));
  }
  return cache.get(key);
}

/** @returns {Token[]} les mots, sans la ponctuation */
export const wordsOf = (sentence) => tokenize(sentence).filter((token) => !token.isPunctuation);

/**
 * Indices des tokens occupés par `target`, toutes occurrences comprises.
 * Vide si `target` ne tombe pas sur des limites de mots.
 */
export function findTokens(tokens, target) {
  const found = new Set();
  for (let start = 0; start < tokens.length; start++) {
    let end = start;
    let text = '';
    while (end < tokens.length && text.length < target.length) text += tokens[end++].zh;
    if (text === target) for (let i = start; i < end; i++) found.add(i);
  }
  return found;
}

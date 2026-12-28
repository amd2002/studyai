import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDocument } from '../js/core/course.js';
import { isDigest } from '../js/core/digest.js';
import { glossOf } from '../js/core/gloss.js';
import { findTokens, isHan, tokenize, wordsOf } from '../js/core/tokenizer.js';

/** Ce qu'un cours doit respecter avant d'aller dans l'app, qu'il soit public ou privé. */

/** Les morceaux d'un caractère couvrent chaque trait une seule fois. */
function checkHanzi({ char, parts }) {
  const file = JSON.parse(readFileSync(`strokes/${char.codePointAt(0) % 64}.json`, 'utf8'));
  const covered = parts.flatMap(({ strokes }) => strokes).sort((a, b) => a - b);
  assert.deepEqual(covered, [...file[char].strokes.keys()], char);
}

function checkSentence(sentence, course) {
  const words = wordsOf(sentence);
  assert.ok(
    words.every((word) => word.py),
    `pinyin mal aligné : ${sentence.zh}`,
  );
  for (const other of sentence.also ?? []) {
    const letters = words.flatMap(({ zh }) => [...zh]).sort();
    assert.deepEqual([...other].sort(), letters, `${other} : pas les mêmes mots`);
  }
  const explained = glossOf(sentence, course)
    .map(({ zh }) => zh)
    .join('|');
  for (const { zh } of words) {
    assert.ok(explained.includes(zh), `${zh} manque au mot à mot de « ${sentence.zh} »`);
  }
}

/** Une seule bonne réponse, et chaque caractère expliqué par la leçon ou par les mots utiles. */
function checkBookExercise({ type, solution, help, lines = [], options = [] }, course) {
  const context = { ...course, glossary: [...course.glossary, ...help] };
  if (type === 'build') checkSentence(solution, context);
  assert.equal(new Set(options.map(({ zh }) => zh)).size, options.length, solution.zh);
  const explained = [...context.words, ...context.glossary].map(({ zh }) => zh).join('');
  const isTranslated = ({ fr }) => Boolean(fr);
  const toExplain = [solution, ...lines, ...options.filter((option) => !isTranslated(option))];
  const shown = toExplain.map(({ zh }) => zh).join('');
  const unknown = [...shown].filter((char) => isHan(char) && !explained.includes(char));
  assert.deepEqual(unknown, [], `à ajouter aux mots utiles de « ${solution.zh} »`);
}

function checkPinyin(entry) {
  assert.ok(
    wordsOf(entry).every((word) => word.py),
    `pinyin mal aligné : ${entry.zh}`,
  );
}

/** Les sens d'un mot. Une virgule entre parenthèses ne sépare pas deux sens. */
const meaningsOf = ({ fr }) => fr.split(/[;,](?![^(]*\))/).map((meaning) => meaning.trim());

function checkDistinctMeanings(words) {
  const owner = new Map();
  for (const word of words) {
    for (const meaning of meaningsOf(word)) {
      assert.ok(!owner.has(meaning), `${word.zh} et ${owner.get(meaning)} : même sens`);
      owner.set(meaning, word.zh);
    }
  }
}

/** Un mot chinois cité dans une explication est suivi de son pinyin entre parenthèses. */
const QUOTED_WITHOUT_PINYIN = /[\u3400-\u9fff](?![\u3400-\u9fff…]| \()/u;

function checkExample(example) {
  checkPinyin(example);
  assert.ok(findTokens(tokenize(example), example.gap).size, `trou mal placé : ${example.zh}`);
  assert.equal(new Set(example.wrong.map(({ zh }) => zh)).size, example.wrong.length, example.zh);
}

/** Le résumé du prof : `js/core/digest.js`. */
export function checkDigest(digest) {
  assert.deepEqual(parseDocument(digest, digest.id), digest, digest.id);
  for (const { number, title, words, grammar } of digest.lessons) {
    checkPinyin(title);
    checkDistinctMeanings(words);
    assert.equal(new Set(words.map(({ zh }) => zh)).size, words.length, `leçon ${number}`);
    for (const { fr } of words) assert.ok(![...fr].some(isHan), `chinois sans pinyin : ${fr}`);
    for (const { fr, examples } of grammar) {
      assert.doesNotMatch(fr, QUOTED_WITHOUT_PINYIN, 'chinois sans pinyin');
      examples.forEach(checkExample);
    }
  }
}

export function checkCourse(course) {
  if (isDigest(course)) return checkDigest(course);
  assert.deepEqual(parseDocument(course, course.id), course, course.id);
  course.sentences.forEach((sentence) => checkSentence(sentence, course));
  [...course.words, ...course.glossary, ...course.grammar.flatMap((g) => g.examples ?? [])].forEach(
    checkPinyin,
  );
  course.hanzi.forEach(checkHanzi);
  course.exercises?.forEach((exercise) => checkBookExercise(exercise, course));
}

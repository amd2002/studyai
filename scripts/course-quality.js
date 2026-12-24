import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCourse } from '../js/core/course.js';
import { glossOf } from '../js/core/gloss.js';
import { wordsOf } from '../js/core/tokenizer.js';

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

function checkPinyin(entry) {
  assert.ok(
    wordsOf(entry).every((word) => word.py),
    `pinyin mal aligné : ${entry.zh}`,
  );
}

export function checkCourse(course) {
  assert.deepEqual(parseCourse(course, course.id), course, course.id);
  course.sentences.forEach((sentence) => checkSentence(sentence, course));
  [...course.words, ...course.glossary, ...course.grammar.flatMap((g) => g.examples ?? [])].forEach(
    checkPinyin,
  );
  course.hanzi.forEach(checkHanzi);
}

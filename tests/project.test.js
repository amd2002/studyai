import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { parseCourse } from '../js/core/course.js';
import { glossOf } from '../js/core/gloss.js';
import { wordsOf } from '../js/core/tokenizer.js';

test('index.html précharge tous les modules', () => {
  const page = readFileSync('index.html', 'utf8');
  const modules = readdirSync('js', { recursive: true }).filter((file) => file.endsWith('.js'));
  for (const file of modules) assert.ok(page.includes(`js/${file.replaceAll('\\', '/')}"`), file);
});

test('les morceaux d’un caractère couvrent chaque trait une seule fois', () => {
  const courses = JSON.parse(readFileSync('courses.json', 'utf8'));
  for (const { char, parts } of courses.flatMap((course) => course.hanzi)) {
    const file = JSON.parse(readFileSync(`strokes/${char.codePointAt(0) % 64}.json`, 'utf8'));
    const covered = parts.flatMap(({ strokes }) => strokes).sort((a, b) => a - b);
    assert.deepEqual(covered, [...file[char].strokes.keys()], char);
  }
});

test('courses.json ne contient que des cours complets, au pinyin aligné', () => {
  const courses = JSON.parse(readFileSync('courses.json', 'utf8'));
  assert.equal(new Set(courses.map(({ id }) => id)).size, courses.length, 'id en double');
  for (const course of courses) {
    assert.deepEqual(parseCourse(course, course.id), course, course.id);
    for (const sentence of course.sentences) {
      assert.ok(
        wordsOf(sentence).every((word) => word.py),
        sentence.zh,
      );
      for (const other of sentence.also ?? []) {
        const words = wordsOf(sentence).flatMap(({ zh }) => [...zh]);
        assert.deepEqual([...other].sort(), words.sort(), `${other} : pas les mêmes mots`);
      }
      const explained = glossOf(sentence, course)
        .map(({ zh }) => zh)
        .join('|');
      for (const { zh } of wordsOf(sentence)) {
        assert.ok(explained.includes(zh), `${zh} manque au mot à mot de « ${sentence.zh} »`);
      }
    }
  }
});

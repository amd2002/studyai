import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { checkCourse } from '../scripts/course-quality.js';

test('index.html précharge tous les modules', () => {
  const page = readFileSync('index.html', 'utf8');
  const modules = readdirSync('js', { recursive: true }).filter((file) => file.endsWith('.js'));
  for (const file of modules) assert.ok(page.includes(`js/${file.replaceAll('\\', '/')}"`), file);
});

test('courses.json ne contient que des cours complets et bien expliqués', () => {
  const courses = JSON.parse(readFileSync('courses.json', 'utf8'));
  assert.equal(new Set(courses.map(({ id }) => id)).size, courses.length, 'id en double');
  courses.forEach(checkCourse);
});

test('le modèle de leçon de LECONS.md est complet et juste', () => {
  const model = JSON.parse(readFileSync('tests/fixtures/complete-course.json', 'utf8'));
  checkCourse(model);
  for (const field of ['glossary', 'grammar', 'hanzi', 'exercises']) {
    assert.ok(model[field].length, `${field} doit avoir un exemple`);
  }
});

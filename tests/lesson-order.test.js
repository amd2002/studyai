import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonNumber, sortLessons } from '../js/core/lesson-order.js';

const course = (id, subject = 'boya') => ({ id, subject });

test('les leçons ajoutées dans le désordre sont rangées par numéro', () => {
  const added = ['c1abc', 'boya-15', 'boya-10-lecture', 'boya-02', 'boya-10', 'boya-01', 'c0abc'];
  assert.deepEqual(
    sortLessons(added.map((id) => course(id))).map(({ id }) => id),
    ['boya-01', 'boya-02', 'boya-10', 'boya-10-lecture', 'boya-15', 'c1abc', 'c0abc'],
  );
});

test('seule une leçon de son livre a un numéro', () => {
  assert.equal(lessonNumber(course('speaking-12', 'speaking')), 12);
  assert.equal(lessonNumber(course('cours-2026-12-24-avion')), null);
  assert.equal(lessonNumber(course('boya-02', 'speaking')), null);
});

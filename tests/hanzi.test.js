import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCourse } from '../js/core/course.js';
import { writingLesson } from '../js/core/exercises.js';
import { assemble, strokesOfFirstPart } from '../js/core/hanzi.js';
import { emptyProgress } from '../js/core/progress.js';
import { Session } from '../js/core/session.js';
import { SAMPLE_COURSES } from './fixtures/courses.js';

const part = (zh, strokes) => ({ zh, py: 'x', fr: 'y', strokes });
const HANG = {
  char: '航',
  py: 'háng',
  fr: 'naviguer',
  story: 'Un bateau.',
  isTrick: false,
  parts: [part('舟', [0, 1, 2, 3, 4, 5]), part('亢', [6, 7, 8, 9])],
};
const word = { zh: '航班', py: 'hángbān', fr: 'vol' };

test('un caractère à morceaux : histoire, puzzle, fin à écrire, puis de mémoire', () => {
  const context = { courses: [{ hanzi: [HANG] }], progress: emptyProgress() };
  const exercises = writingLesson([{ ...word, zh: '航' }], context);
  assert.deepEqual(
    exercises.map(({ kind, withModel, startAt }) => [kind, withModel, startAt]),
    [
      ['story', undefined, undefined],
      ['assemble', undefined, undefined],
      ['write', true, 6],
      ['write', false, 0],
    ],
  );
});

test('un caractère sans morceaux garde le modèle', () => {
  const context = { courses: [{ hanzi: [] }], progress: emptyProgress() };
  const kinds = writingLesson([word], context).map(({ kind }) => kind);
  assert.ok(kinds.every((kind) => kind === 'write'));
});

test('un morceau écrit en deux fois ne se finit pas', () => {
  assert.equal(strokesOfFirstPart({ parts: [part('囗', [0, 1, 5]), part('口', [2, 3, 4])] }), 0);
});

test('le puzzle contient toutes les bonnes pièces, même en double', () => {
  const ban = { ...HANG, parts: [part('王', [0]), part('刂', [1]), part('王', [2])] };
  const { pieces, answer } = assemble(ban, [ban, HANG]);
  assert.deepEqual(answer, ['王', '刂', '王']);
  assert.equal(pieces.filter(({ zh }) => zh === '王').length, 2);
  assert.equal(pieces.length, 5);
});

test('après une erreur, on réécrit le caractère en entier', () => {
  const retry = Session.retryOf({ kind: 'write', withModel: true, startAt: 6 });
  assert.deepEqual([retry.withModel, retry.startAt], [true, 0]);
});

test('un caractère mal rempli est ignoré', () => {
  const [sample] = SAMPLE_COURSES;
  const char = sample.words[0].zh[0];
  const hanziOf = (hanzi) => parseCourse({ ...sample, hanzi }, 'c1').hanzi.length;
  assert.equal(hanziOf([{ ...HANG, char }]), 1);
  assert.equal(hanziOf([{ ...HANG, char, story: '' }, { ...HANG, char, parts: [] }, null]), 0);
});

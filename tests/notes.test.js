import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isNote, parseCourse, parseDocument } from '../js/core/course.js';
import { buildNoteLesson } from '../js/core/exercises.js';
import { emptyProgress } from '../js/core/progress.js';
import { checkCourse } from '../scripts/course-quality.js';

const note = JSON.parse(readFileSync('tests/fixtures/class-note.json', 'utf8'));

test('le modèle de note de classe de LECONS.md est complet et juste', () => checkCourse(note));

test('une note n’est jamais prise pour un cours', () => {
  assert.equal(parseCourse(note, note.id), null);
  assert.ok(isNote(parseDocument(note, note.id)));
  assert.equal(
    parseDocument({ ...note, kind: undefined }, note.id),
    null,
    'trop court pour un cours',
  );
});

test('une date illisible est laissée vide', () => {
  assert.equal(parseDocument({ ...note, date: 'hier' }, note.id).date, '');
});

test('réviser une note montre chaque mot avant de le demander', () => {
  const progress = emptyProgress();
  const exercises = buildNoteLesson(note, { courses: [note], progress, canListen: true });
  const taught = new Set();
  for (const { kind, item, practises } of exercises) {
    if (kind === 'learn') taught.add(item.zh);
    if (practises) assert.ok(taught.has(practises), practises);
  }
  assert.equal(taught.size, note.words.length);
});

test('les mots nouveaux passent avant ceux déjà vus', () => {
  const words = Array.from({ length: 8 }, (_, i) => ({ zh: `字${i}`, py: 'zì', fr: `mot ${i}` }));
  const progress = { ...emptyProgress(), words: { 字0: { l: 1, d: '2099-01-01', t: 1 } } };
  const long = { ...note, words };
  const exercises = buildNoteLesson(long, { courses: [long], progress, canListen: false });
  const taught = exercises.filter(({ kind }) => kind === 'learn').map(({ item }) => item.zh);
  assert.deepEqual(taught, ['字1', '字2', '字3', '字4', '字5', '字6']);
});

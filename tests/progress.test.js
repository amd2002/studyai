import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey } from '../js/core/dates.js';
import { addXp, emptyProgress, mergeProgress, review, streak } from '../js/core/progress.js';

const noon = new Date(2026, 11, 31, 12);

test('les jours passent bien d’une année à l’autre', () => {
  assert.equal(dayKey(1, noon), '2027-01-01');
});

test('une bonne réponse espace les révisions', () => {
  const first = review(undefined, true, noon);
  assert.deepEqual([first.l, first.d], [1, '2027-01-01']);
});

test('répéter le même jour ne fait pas monter de niveau', () => {
  const first = review(undefined, true, noon);
  assert.equal(review(first, true, noon).l, 1);
});

test('une erreur fait redescendre, jamais sous zéro', () => {
  assert.equal(review({ l: 5, d: '2027-02-01', t: 0 }, false, noon).l, 3);
  assert.equal(review({ l: 1, d: '2026-12-31', t: 0 }, false, noon).l, 0);
});

test('la série tient tant que la journée n’est pas finie', () => {
  const progress = emptyProgress();
  addXp(progress, 10, '2026-12-29');
  addXp(progress, 10, '2026-12-30');
  assert.equal(streak(progress, noon), 2);
  addXp(progress, 10, '2026-12-31');
  assert.equal(streak(progress, noon), 3);
});

test('fusionner deux sauvegardes ne perd rien', () => {
  const phone = {
    ...emptyProgress(),
    xp: 50,
    done: { 's1-0': 1 },
    words: { 山: { l: 1, d: 'x', t: 1 } },
  };
  const account = { xp: 30, done: { 's1-1': 1 }, words: { 山: { l: 2, d: 'y', t: 2 } } };
  const merged = mergeProgress(phone, account);
  assert.equal(merged.xp, 50);
  assert.deepEqual(Object.keys(merged.done), ['s1-0', 's1-1']);
  assert.equal(merged.words.山.l, 2);
  assert.deepEqual(merged.hz, {});
});

test('réunir deux sauvegardes garde le dernier cours étudié', () => {
  const old = { ...emptyProgress(), studied: { id: 'boya-10', t: 1 } };
  const recent = { ...emptyProgress(), studied: { id: 'boya-02', t: 2 } };
  assert.equal(mergeProgress(old, recent).studied.id, 'boya-02');
  assert.equal(mergeProgress(recent, old).studied.id, 'boya-02');
  assert.equal(mergeProgress(recent, {}).studied.id, 'boya-02');
});

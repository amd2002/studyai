import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Session } from '../js/core/session.js';

const exercises = Array.from({ length: 8 }, () => ({ kind: 'choice' }));

const answerAll = (session, answers) =>
  answers.forEach((correct, i) => {
    if (i) session.advance();
    session.answer(correct);
  });

test('cinq bonnes réponses de suite font une série', () => {
  const session = new Session({ exercises });
  answerAll(session, [true, true, true, true]);
  assert.equal(session.isCombo, false);
  session.advance();
  session.answer(true);
  assert.equal(session.streak, 5);
  assert.equal(session.isCombo, true);
});

test('une erreur remet la série à zéro', () => {
  const session = new Session({ exercises });
  answerAll(session, [true, true, false]);
  assert.equal(session.streak, 0);
  assert.equal(session.isCombo, false);
});

test('la série survit à un rechargement', () => {
  const session = new Session({ exercises });
  answerAll(session, [true, true]);
  assert.equal(new Session(session.toJSON()).streak, 2);
});

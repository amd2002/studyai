import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkDigest } from '../scripts/course-quality.js';
import { parseCourse, parseDocument } from '../js/core/course.js';
import { buildRound, countKnown, findLesson } from '../js/core/digest.js';
import { emptyProgress } from '../js/core/progress.js';
import { Session } from '../js/core/session.js';
import { hasClearTones, toneVariants } from '../js/core/tones.js';

const digest = JSON.parse(readFileSync('tests/fixtures/digest.json', 'utf8'));
const [lesson] = digest.lessons;
const context = (progress = emptyProgress()) => ({ progress, canListen: true });
const later = '2099-01-01';

test('le modèle de résumé est complet et juste', () => checkDigest(digest));

test('un résumé n’est jamais pris pour un cours', () => {
  assert.equal(parseCourse(digest, digest.id), null);
  assert.equal(parseDocument(digest, digest.id).kind, 'digest');
});

test('un résumé abîmé est refusé, ou réduit à ce qui est jouable', () => {
  assert.equal(parseDocument({ kind: 'digest' }, 'x'), null);
  assert.equal(parseDocument({ kind: 'digest', lessons: [null, { number: 1 }] }, 'x'), null);
  const broken = structuredClone(digest);
  broken.lessons[0].grammar[0].examples[0].gap = '没有';
  assert.deepEqual(parseDocument(broken, 'x').lessons[0].grammar, []);
});

test('une partie ne demande que ce qu’elle vient de montrer', () => {
  const [preview, ...games] = buildRound(lesson, context());
  const shown = preview.words.map(({ zh }) => zh);
  assert.equal(shown.length, 5);
  let isRuleShown = false;
  for (const game of games) {
    if (game.kind === 'grammar') isRuleShown = true;
    if (game.practises) assert.ok(shown.includes(game.practises), game.practises);
    if (game.understands) assert.ok(isRuleShown, 'la règle vient avant son trou');
    if (game.optionsIn === 'fr') game.options.forEach(({ zh }) => assert.ok(shown.includes(zh)));
  }
});

test('chaque question a une seule bonne réponse', () => {
  const questions = buildRound(lesson, context()).filter(({ kind }) => kind === 'choice');
  for (const { options, answer } of questions) {
    assert.equal(options.filter(({ zh }) => zh === answer).length, 1);
    assert.equal(new Set(options.map(({ zh }) => zh)).size, options.length);
    assert.ok(options.every(({ py }) => py));
  }
});

test('le mot raté revient d’abord, puis les mots jamais vus', () => {
  const progress = emptyProgress();
  for (const { zh } of lesson.words.slice(0, 5)) progress.words[zh] = { l: 1, d: later, t: 1 };
  progress.words[lesson.words[3].zh] = { l: 0, d: later, t: 1 };
  const [{ words }] = buildRound(lesson, context(progress));
  assert.deepEqual(words.slice(0, 3), [lesson.words[3], lesson.words[5], lesson.words[6]]);
  assert.equal(countKnown(lesson, progress), 4);
});

test('une leçon sans grammaire se joue quand même', () => {
  const games = buildRound(findLesson(digest, 2), context());
  assert.ok(games.every(({ kind }) => kind !== 'grammar'));
});

test('sans son, la question d’écoute montre le mot', () => {
  const heard = buildRound(lesson, context()).filter(({ stimulus }) => stimulus?.listen);
  assert.ok(heard.length);
  heard.forEach(({ withoutSound }) => assert.ok(withoutSound.stimulus.word));
  const silent = buildRound(lesson, { ...context(), canListen: false });
  assert.ok(silent.every(({ stimulus }) => !stimulus?.listen));
});

test('le score compte seulement le premier essai', () => {
  const session = new Session({ exercises: [{ kind: 'choice' }, { kind: 'choice' }] });
  for (const correct of [false, true, false, true]) {
    session.answer(correct);
    session.advance();
  }
  assert.ok(session.isFinished);
  assert.deepEqual(session.score, { right: 1, total: 2 });
});

test('une partie est courte : une seule question par mot, sans fiche à revoir', () => {
  for (let i = 0; i < 20; i++) {
    const games = buildRound(lesson, context());
    const asked = games.flatMap(({ practises }) => practises ?? []);
    assert.equal(games.length, 9);
    assert.deepEqual(asked.toSorted(), games[0].words.map(({ zh }) => zh).toSorted());
    const questions = games.filter(({ kind }) => kind === 'choice');
    assert.ok(questions.every(({ checksOnTap, refresher }) => checksOnTap && !refresher));
  }
});

test('les faux pinyins changent un seul ton', () => {
  assert.deepEqual(toneVariants('chá'), ['chā', 'chǎ', 'chà']);
  assert.ok(!toneVariants('shuǐguǒ').includes('shuíguǒ'), 'ce serait la vraie prononciation');
  assert.equal(hasClearTones({ zh: '一样' }), false);
  assert.equal(hasClearTones({ zh: 'T恤衫' }), false);
});

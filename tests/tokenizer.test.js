import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countSyllables, findTokens, tokenize, wordsOf } from '../js/core/tokenizer.js';
import { SEED_COURSES } from '../js/data/seed-courses.js';

test('compte les syllabes du pinyin', () => {
  const cases = { huánjìng: 2, jiànshēnfáng: 3, liǎojiě: 2, nǎr: 2, èr: 1, "Xī'ān": 2, lǚxíng: 2 };
  for (const [word, count] of Object.entries(cases))
    assert.equal(countSyllables(word), count, word);
});

test('découpe une phrase en suivant le pinyin', () => {
  const tokens = tokenize({ zh: '我哪儿都想去。', py: 'Wǒ nǎr dōu xiǎng qù.' });
  assert.deepEqual(
    tokens.map((token) => token.zh),
    ['我', '哪儿', '都', '想', '去', '。'],
  );
});

test('reste utilisable quand le pinyin est faux', () => {
  const tokens = tokenize({ zh: '我去超市。', py: 'Wǒ qù' });
  assert.equal(tokens.map((token) => token.zh).join(''), '我去超市。');
});

test('trouve toutes les occurrences, sans couper un mot', () => {
  const tokens = tokenize({ zh: '一边吃一边喝。', py: 'Yìbiān chī yìbiān hē.' });
  assert.deepEqual([...findTokens(tokens, '一边')], [0, 2]);
  assert.equal(findTokens(tokens, '边').size, 0);
});

test('toutes les phrases des cours fournis ont un pinyin aligné', () => {
  for (const { sentences } of SEED_COURSES) {
    for (const sentence of sentences) {
      assert.ok(
        wordsOf(sentence).every((token) => token.py),
        sentence.zh,
      );
    }
  }
});

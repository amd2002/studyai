import assert from 'node:assert/strict';
import { test } from 'node:test';
import { misplacedWords } from '../js/core/compare.js';

const misplaced = (given, expected) => {
  const words = given.split(' ');
  return [...misplacedWords(words, expected.split(' '))].map((i) => words[i]);
};

test('trouve le mot mal placé, sans accuser les autres', () => {
  assert.equal(misplaced('玛丽 你 是 呀', '玛丽 是 你 呀').length, 1);
  assert.deepEqual(misplaced('很 苹果 便宜', '苹果 很 便宜').length, 1);
  assert.deepEqual(misplaced('苹果 很 便宜', '苹果 很 便宜'), []);
});

test('trouve les mots en trop', () => {
  assert.deepEqual(misplaced('我 去 国 超市', '我 去 超市'), ['国']);
});

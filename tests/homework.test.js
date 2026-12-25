import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paperHomework } from '../js/core/homework.js';
import { emptyProgress } from '../js/core/progress.js';

const word = (zh) => ({ zh, py: '', fr: zh });
const words = ['飞机', '晚点', '学生', '老师', '水果', '行李'].map(word);
const ask = (zh, extra) => ({ kind: 'choice', reveal: word(zh), ...extra });

test('un mot raté s’écrit plus qu’un mot fragile, et un mot su une seule fois', () => {
  const progress = { ...emptyProgress(), words: { 学生: { l: 4 } } };
  const exercises = [ask('学生'), ask('飞机'), ask('晚点'), ask('晚点', { isRetry: true })];
  assert.deepEqual(
    paperHomework(exercises, words, progress).map(({ word: { zh }, times }) => [zh, times]),
    [
      ['晚点', 5],
      ['飞机', 3],
      ['学生', 1],
    ],
  );
});

test('après des phrases seules, on écrit les mots de ces phrases', () => {
  const exercises = [{ kind: 'learn', item: word('飞机晚点了') }];
  const homework = paperHomework(exercises, words, emptyProgress());
  assert.deepEqual(
    homework.map(({ word: { zh } }) => zh),
    ['飞机', '晚点'],
  );
});

test('jamais plus de quatre mots, et chacun une seule fois', () => {
  const exercises = [{ kind: 'pairs', left: words }];
  const homework = paperHomework(exercises, [...words, ...words], emptyProgress());
  assert.equal(homework.length, 4);
  assert.equal(new Set(homework.map(({ word: { zh } }) => zh)).size, 4);
});

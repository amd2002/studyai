import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocksOf, glossOf } from '../js/core/gloss.js';

const entry = (zh, fr) => ({ zh, py: 'x', fr });

test('le mot à mot suit la phrase et préfère les mots les plus longs', () => {
  const sentence = { zh: '他今天回国了。', py: 'Tā jīntiān huí guó le.', fr: '' };
  const course = {
    words: [entry('回国', 'rentrer au pays')],
    glossary: [entry('回', 'rentrer'), entry('今天', 'aujourd’hui'), entry('他', 'il')],
  };
  assert.deepEqual(
    glossOf(sentence, course).map(({ zh }) => zh),
    ['他', '今天', '回国'],
  );
});

test('les mots appris ensemble forment un seul bloc, avec le pinyin de la phrase', () => {
  const sentence = { zh: '他一回国就来。', py: 'Tā yì huí guó jiù lái.', fr: '' };
  const course = { words: [entry('回国', 'rentrer au pays')], glossary: [entry('一', 'dès que')] };
  assert.deepEqual(blocksOf(sentence, course), [
    { zh: '他', py: 'tā' },
    { zh: '一', py: 'yì' },
    { zh: '回国', py: 'huí guó' },
    { zh: '就', py: 'jiù' },
    { zh: '来', py: 'lái' },
  ]);
});

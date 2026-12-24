import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glossOf } from '../js/core/gloss.js';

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

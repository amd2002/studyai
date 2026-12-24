import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rankChineseVoices, voiceLabel } from '../js/core/voices.js';

const voice = (name, lang = 'zh-CN', localService = true) => ({ name, lang, localService });
const names = (voices) => rankChineseVoices(voices).map(({ name }) => name);

test('une voix naturelle passe avant les voix robotiques', () => {
  assert.deepEqual(names([voice('Eddy (chinois)'), voice('Tingting'), voice('Lili (Premium)')]), [
    'Lili (Premium)',
    'Tingting',
    'Eddy (chinois)',
  ]);
});

test('le mandarin de Chine passe avant celui de Taïwan, et le cantonais est écarté', () => {
  assert.deepEqual(
    names([
      voice('Sinji', 'zh-HK'),
      voice('Meijia', 'zh-TW'),
      voice('Tingting'),
      voice('Amélie', 'fr-FR'),
    ]),
    ['Tingting', 'Meijia'],
  );
});

test('une voix de l’appareil passe avant une voix en ligne', () => {
  assert.deepEqual(names([voice('Google 普通话', 'zh-CN', false), voice('Tingting')]), [
    'Tingting',
    'Google 普通话',
  ]);
});

test('le nom affiché est court', () => {
  assert.equal(voiceLabel(voice('Tingting (chinois, Chine)')), 'Tingting');
});

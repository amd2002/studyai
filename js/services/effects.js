import { read, write } from './local-storage.js';

/** Petits sons de réussite et d'erreur, fabriqués par le navigateur (aucun fichier). */
const KEY = 'studyai-zh-fx';
const SOUNDS = {
  success: { wave: 'sine', notes: [660, 990] },
  failure: { wave: 'triangle', notes: [260, 196] },
};
const VOLUME = 0.16;
const SILENCE = 0.0001;

let enabled = read(KEY) !== '0';
let context = null;

export const effectsEnabled = () => enabled;

export function toggleEffects() {
  enabled = !enabled;
  write(KEY, enabled ? '1' : '0');
}

function playNote(wave, frequency, start) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.exponentialRampToValueAtTime(VOLUME, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + 0.22);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.24);
}

/** @param {keyof typeof SOUNDS} name */
export function playEffect(name) {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!enabled || !AudioContext) return;
  context ??= new AudioContext();
  context.resume();
  const { wave, notes } = SOUNDS[name];
  notes.forEach((frequency, i) => playNote(wave, frequency, context.currentTime + i * 0.11));
}

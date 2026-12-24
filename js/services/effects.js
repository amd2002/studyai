import { read, write } from './local-storage.js';

/** Sons de l'app, fabriqués par le navigateur : aucun fichier, donc rien à télécharger. */
const KEY = 'studyai-zh-fx';
const SILENCE = 0.0001;
const ATTACK = 0.006;

/** Un timbre est une somme d'harmoniques : [multiple de la note, force, durée en secondes]. */
const TIMBRES = {
  bell: [
    [1, 0.17, 0.75],
    [2, 0.07, 0.5],
    [3, 0.035, 0.28],
    [5.4, 0.012, 0.1],
  ],
  wood: [
    [1, 0.1, 0.05],
    [2.6, 0.03, 0.025],
  ],
  soft: [
    [1, 0.16, 0.3],
    [2, 0.03, 0.15],
  ],
};

/** Notes en demi-tons au-dessus du do central ; `gap` est l'écart entre deux notes, en secondes. */
const SOUNDS = {
  tap: { timbre: 'wood', notes: [17], gap: 0 },
  match: { timbre: 'bell', notes: [19], gap: 0 },
  success: { timbre: 'bell', notes: [7, 12], gap: 0.09 },
  combo: { timbre: 'bell', notes: [7, 12, 16, 19, 24], gap: 0.075 },
  failure: { timbre: 'soft', notes: [-3, -7], gap: 0.13 },
  finish: { timbre: 'bell', notes: [0, 4, 7, 12, 7, 12, 16], gap: 0.12 },
  chest: { timbre: 'bell', notes: [12, 14, 16, 19, 21, 24, 28], gap: 0.06 },
};
const MIDDLE_C = 261.63;
/** Chaque bonne réponse de suite sonne un peu plus haut, jusqu'à cette limite. */
const RISING_STEPS = [0, 2, 4, 5, 7];

let enabled = read(KEY) !== '0';
let context = null;

export const effectsEnabled = () => enabled;

export function toggleEffects() {
  enabled = !enabled;
  write(KEY, enabled ? '1' : '0');
}

function playPartial(frequency, volume, duration, start) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + ATTACK);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function playNote(timbre, semitones, start) {
  const frequency = MIDDLE_C * 2 ** (semitones / 12);
  for (const [multiple, volume, duration] of TIMBRES[timbre]) {
    playPartial(frequency * multiple, volume, duration, start);
  }
}

/**
 * @param {keyof typeof SOUNDS} name
 * @param {{ streak?: number }} [options]  bonnes réponses de suite : le son monte avec elles
 */
export function playEffect(name, { streak = 1 } = {}) {
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!enabled || !AudioContext) return;
  context ??= new AudioContext();
  context.resume();
  const { timbre, notes, gap } = SOUNDS[name];
  const rise = RISING_STEPS[Math.min(Math.max(streak, 1), RISING_STEPS.length) - 1];
  notes.forEach((note, i) => playNote(timbre, note + rise, context.currentTime + i * gap));
}

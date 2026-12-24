import { rankChineseVoices, voiceLabel } from '../core/voices.js';
import { useCapability } from './claude.js';
import { read, write } from './local-storage.js';

/**
 * Lit le chinois : voix du téléphone si elle existe, sinon voix de Claude.
 * Sur téléphone, c'est Claude qui dessine le bouton du son, et il est coupé à chaque ouverture.
 */
const RATE = { normal: 0.85, slow: 0.7 };
const MESSAGES = {
  rate_limited: 'Trop d’écoutes à la suite, attends un peu.',
  upstream_error: 'Le son n’a pas marché. Réessaie.',
};
const GONE = new Set(['not_granted', 'unavailable', 'capability_disabled', 'capability_removed']);

const VOICE_KEY = 'studyai-zh-voice';

let phoneVoices = [];
let phoneVoice = null;
let claudeVoice = null;
/** @type {boolean | null} null : pas de bouton de Claude, le son est libre */
let claudeSoundOn = null;
let muted = false;
let lastRequest = 0;
let callbacks = { onMessage: () => {}, onLost: () => {} };

function findPhoneVoice() {
  const found = rankChineseVoices(globalThis.speechSynthesis?.getVoices() ?? []);
  if (!found.length) return; // La liste peut revenir vide un instant : on garde la voix déjà trouvée.
  phoneVoices = found;
  const chosen = read(VOICE_KEY);
  phoneVoice = found.find(({ voiceURI }) => voiceURI === chosen) ?? found[0];
}

/** Nom de la voix du téléphone ; null s'il n'y a pas de choix à faire. */
export const voiceName = () => (phoneVoices.length > 1 ? voiceLabel(phoneVoice) : null);

export function nextVoice() {
  if (!phoneVoices.length) return;
  phoneVoice = phoneVoices[(phoneVoices.indexOf(phoneVoice) + 1) % phoneVoices.length];
  write(VOICE_KEY, phoneVoice.voiceURI);
}

/** @param {{ soundSlot: Element, onMessage: (text: string) => void, onLost: () => void }} options */
export async function initAudio({ soundSlot, ...handlers }) {
  callbacks = handlers;
  if (globalThis.speechSynthesis) {
    findPhoneVoice();
    speechSynthesis.onvoiceschanged = findPhoneVoice;
  }
  const voice = await useCapability('tts');
  if (!voice) return;
  if (!phoneVoice) {
    soundSlot.hidden = false;
    const isDrawnByClaude = await voice.soundButton?.(soundSlot).catch(() => false);
    soundSlot.hidden = !isDrawnByClaude;
    if (isDrawnByClaude) {
      claudeSoundOn = false;
      voice.onSound(({ drawn, on }) => {
        claudeSoundOn = drawn ? on : null;
      });
    }
  }
  claudeVoice = voice;
}

const hasSound = () => Boolean(phoneVoice || (claudeVoice && claudeSoundOn !== false));

export const canListen = () => !muted && hasSound();

/** Coupé par l'élève, donc il peut le remettre. */
export const isMuted = () => muted && hasSound();

/** Le son existe, mais l'élève doit d'abord l'activer. */
export const isSoundWaiting = () =>
  !muted && !phoneVoice && Boolean(claudeVoice) && claudeSoundOn === false;

export function mute() {
  muted = true;
  stop();
}

export function unmute() {
  muted = false;
}

export function stop() {
  lastRequest++;
  globalThis.speechSynthesis?.cancel();
  claudeVoice?.stop().catch(() => {});
}

function speakWithPhone(text, rate) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = phoneVoice;
  utterance.lang = phoneVoice.lang;
  utterance.rate = rate;
  return new Promise((resolve) => {
    utterance.onend = () => resolve(true);
    utterance.onerror = () => resolve(false);
    speechSynthesis.speak(utterance);
  });
}

/** Une phrase interrompue par la suivante n'est pas une panne : elle est ignorée. */
async function speakWithClaude(text, rate) {
  try {
    await claudeVoice.speak(text, { rate, language: 'zh-CN' });
    return true;
  } catch (error) {
    if (GONE.has(error?.code)) {
      claudeVoice = null;
      callbacks.onMessage('Le son n’est pas disponible ici : je montre le pinyin à la place.');
      callbacks.onLost();
    } else if (MESSAGES[error?.code]) {
      callbacks.onMessage(MESSAGES[error.code]);
    }
    return false;
  }
}

/** @returns {Promise<boolean>} vrai si la phrase a été dite jusqu'au bout */
export async function speak(text, { slow = false } = {}) {
  if (!canListen()) return false;
  const request = ++lastRequest;
  const rate = slow ? RATE.slow : RATE.normal;
  const isSpoken = await (phoneVoice ? speakWithPhone(text, rate) : speakWithClaude(text, rate));
  // Certains navigateurs annoncent « fini » pour une phrase coupée par la suivante.
  return isSpoken && request === lastRequest;
}

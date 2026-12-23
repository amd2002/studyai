import { useCapability } from './claude.js';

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

let phoneVoice = null;
let claudeVoice = null;
/** @type {boolean | null} null : pas de bouton de Claude, le son est libre */
let claudeSoundOn = null;
let muted = false;
let callbacks = { onMessage: () => {}, onLost: () => {} };

function findPhoneVoice() {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  phoneVoice =
    voices.find((voice) => /zh[-_]CN/i.test(voice.lang)) ??
    voices.find((voice) => /^(zh|cmn)/i.test(voice.lang) && !/HK|yue/i.test(voice.lang)) ??
    null;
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

export const canListen = () =>
  !muted && Boolean(phoneVoice || (claudeVoice && claudeSoundOn !== false));

/** Le son existe, mais l'élève doit d'abord l'activer. */
export const isSoundWaiting = () =>
  !muted && !phoneVoice && Boolean(claudeVoice) && claudeSoundOn === false;

export function mute() {
  muted = true;
  stop();
}

export function stop() {
  globalThis.speechSynthesis?.cancel();
  claudeVoice?.stop().catch(() => {});
}

function speakWithPhone(text, rate) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = phoneVoice;
  utterance.lang = phoneVoice.lang;
  utterance.rate = rate;
  speechSynthesis.speak(utterance);
}

/** Une phrase interrompue par la suivante n'est pas une panne : elle est ignorée. */
async function speakWithClaude(text, rate) {
  try {
    await claudeVoice.speak(text, { rate, language: 'zh-CN' });
  } catch (error) {
    if (GONE.has(error?.code)) {
      claudeVoice = null;
      callbacks.onMessage('Le son n’est pas disponible ici : je montre le pinyin à la place.');
      callbacks.onLost();
    } else if (MESSAGES[error?.code]) {
      callbacks.onMessage(MESSAGES[error.code]);
    }
  }
}

export function speak(text, { slow = false } = {}) {
  if (!canListen()) return;
  const rate = slow ? RATE.slow : RATE.normal;
  if (phoneVoice) speakWithPhone(text, rate);
  else speakWithClaude(text, rate);
}

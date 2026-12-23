import { useCapability } from './claude.js';

/** Lit le chinois : voix du téléphone si elle existe, sinon voix de Claude. */
const RATE = { normal: 0.85, slow: 0.7 };
/** Un échec aussi rapide veut dire « impossible de parler », pas « phrase interrompue ». */
const IMMEDIATE_FAILURE_MS = 2500;

let phoneVoice = null;
let claudeVoice = null;
let muted = false;
let lastRequest = 0;
let onFailure = () => {};

function findPhoneVoice() {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  phoneVoice =
    voices.find((voice) => /zh[-_]CN/i.test(voice.lang)) ??
    voices.find((voice) => /^(zh|cmn)/i.test(voice.lang) && !/HK|yue/i.test(voice.lang)) ??
    null;
}

export async function initAudio({ onUnavailable }) {
  onFailure = onUnavailable;
  if (globalThis.speechSynthesis) {
    findPhoneVoice();
    speechSynthesis.onvoiceschanged = findPhoneVoice;
  }
  claudeVoice = await useCapability('tts');
}

export const canListen = () => !muted && Boolean(phoneVoice || claudeVoice);

export function mute() {
  muted = true;
  stop();
}

export function stop() {
  lastRequest++;
  globalThis.speechSynthesis?.cancel();
  claudeVoice?.stop?.();
}

function speakWithPhone(text, rate) {
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = phoneVoice;
  utterance.lang = phoneVoice.lang;
  utterance.rate = rate;
  speechSynthesis.speak(utterance);
}

async function speakWithClaude(text, rate) {
  const request = ++lastRequest;
  const startedAt = Date.now();
  try {
    await claudeVoice.speak(text, { rate, language: 'zh-CN' });
  } catch (error) {
    const wasReplaced = request !== lastRequest;
    if (wasReplaced) return;
    if (error?.code === 'rate_limited') {
      onFailure('Trop d’écoutes à la suite, attends un peu.');
    } else if (Date.now() - startedAt < IMMEDIATE_FAILURE_MS) {
      muted = true;
      onFailure('Le son ne marche pas ici : je montre le pinyin à la place.');
    }
  }
}

export function speak(text, { slow = false } = {}) {
  if (!canListen()) return;
  const rate = slow ? RATE.slow : RATE.normal;
  if (phoneVoice) speakWithPhone(text, rate);
  else speakWithClaude(text, rate);
}

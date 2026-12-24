/** Classe les voix chinoises d'un appareil, de la plus naturelle à la plus robotique. */
const MANDARIN = /^(zh|cmn)/i;
const CANTONESE = /HK|yue/i;
const MAINLAND = /CN|Hans/i;
const NATURAL = /premium|enhanced|natural|siri|améliorée|optimisée|高级|优化/i;
/** Voix de synthèse anciennes d'Apple : elles existent en chinois, mais sonnent comme des robots. */
const ROBOTIC = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;

const score = ({ name, lang, localService }) =>
  (MAINLAND.test(lang) ? 8 : 0) +
  (ROBOTIC.test(name) ? 0 : 4) +
  // Une voix en ligne peut être lente ou bloquée en Chine.
  (localService === false ? 0 : 2) +
  (NATURAL.test(name) ? 1 : 0);

export const rankChineseVoices = (voices) =>
  voices
    .filter(({ lang }) => MANDARIN.test(lang) && !CANTONESE.test(lang))
    .sort((a, b) => score(b) - score(a));

/** « Tingting (chinois) » devient « Tingting ». */
export const voiceLabel = ({ name }) => name.replace(/\s*[(（].*$/, '').trim() || name;

import { dayKey } from './dates.js';

/**
 * Niveau d'un mot ou d'un caractère. Clés courtes car il y en a des centaines à sauvegarder.
 * @typedef {{ l: number, d: string, t: number }} Memory  l = niveau, d = prochain jour de révision, t = dernière réponse (ms)
 *
 * @typedef {object} Progress
 * @property {number} xp
 * @property {Record<string, number>} days   XP gagnés par jour
 * @property {Record<string, number>} done   nombre de fois que chaque étape a été finie
 * @property {Record<string, Memory>} words  mots, en lecture et en écoute
 * @property {Record<string, Memory>} hz     caractères écrits de mémoire
 * @property {Record<string, Memory>} phrases  phrases comprises à la lecture ou à l'écoute
 * @property {Record<string, number>} learnt  par cours, nombre de portions apprises (`daily.js`)
 * @property {Record<string, number>} daily   par jour, nombre d'étapes de la séance finies
 * @property {Record<string, number>} copied  par caractère, nombre de fois recopié en entier
 * @property {{ id: string, t: number } | null} studied  dernier cours appris dans la séance, et quand (ms)
 */

/** Jours avant la prochaine révision, selon le niveau. */
export const REVIEW_DELAYS = [0, 1, 2, 4, 7, 15, 30, 60];
export const ACQUIRED_LEVEL = 3;
export const DAILY_GOAL = 30;
const LEVELS_LOST_ON_MISTAKE = 2;

/** @returns {Progress} */
export const emptyProgress = () => ({
  xp: 0,
  days: {},
  done: {},
  words: {},
  hz: {},
  phrases: {},
  learnt: {},
  daily: {},
  copied: {},
  studied: null,
});

/**
 * Nouvel état d'un élément après une réponse.
 * Réussir avant la date prévue ne fait pas monter de niveau : sinon, refaire
 * dix fois la même leçon suffirait pour « acquérir » un mot en un jour.
 */
export function review(memory, correct, now = new Date()) {
  const today = dayKey(0, now);
  const level = memory?.l ?? 0;
  const due = memory?.d ?? today;
  if (correct && due > today) return { l: level, d: due, t: now.getTime() };

  const next = correct
    ? Math.min(REVIEW_DELAYS.length - 1, level + 1)
    : Math.max(0, level - LEVELS_LOST_ON_MISTAKE);
  return { l: next, d: dayKey(REVIEW_DELAYS[next], now), t: now.getTime() };
}

export const isDue = (memory, today = dayKey()) => memory.d <= today;

export const countAcquired = (memories) =>
  Object.values(memories).filter((memory) => memory.l >= ACQUIRED_LEVEL).length;

export function addXp(progress, amount, today = dayKey()) {
  progress.xp += amount;
  progress.days[today] = (progress.days[today] ?? 0) + amount;
}

export function completeStep(progress, id) {
  progress.done[id] = (progress.done[id] ?? 0) + 1;
}

/** La série reste affichée tant que la journée en cours n'est pas finie. */
export function streak(progress, now = new Date()) {
  let offset = progress.days[dayKey(0, now)] ? 0 : -1;
  let count = 0;
  while (progress.days[dayKey(offset, now)]) {
    count++;
    offset--;
  }
  return count;
}

const mergeMax = (a = {}, b = {}) => {
  const result = { ...a };
  for (const [key, value] of Object.entries(b)) result[key] = Math.max(result[key] ?? 0, value);
  return result;
};

const mergeLatest = (a = {}, b = {}) => {
  const result = { ...a };
  for (const [key, memory] of Object.entries(b)) {
    if (!result[key] || memory.t > result[key].t) result[key] = memory;
  }
  return result;
};

/** Réunit deux sauvegardes (téléphone et compte) sans rien perdre. */
export const mergeProgress = (a, b) => ({
  xp: Math.max(a.xp ?? 0, b.xp ?? 0),
  days: mergeMax(a.days, b.days),
  done: mergeMax(a.done, b.done),
  words: mergeLatest(a.words, b.words),
  hz: mergeLatest(a.hz, b.hz),
  phrases: mergeLatest(a.phrases, b.phrases),
  learnt: mergeMax(a.learnt, b.learnt),
  daily: mergeMax(a.daily, b.daily),
  copied: mergeMax(a.copied, b.copied),
  studied: (b.studied?.t ?? 0) > (a.studied?.t ?? 0) ? b.studied : (a.studied ?? null),
});

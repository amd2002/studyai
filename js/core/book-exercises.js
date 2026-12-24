import { text, toEntries, toEntry, toSentence } from './entries.js';

/**
 * Les exercices du livre, facultatifs.
 *
 * @typedef {import('./course.js').Entry} Entry
 * @typedef {import('./course.js').Sentence} Sentence
 * @typedef {object} BookExercise
 * @property {'build' | 'choose'} type  construire la phrase `solution`, ou choisir la réponse
 * @property {string} task        la consigne
 * @property {number} after       dernière phrase du texte à avoir vue avant cet exercice
 * @property {Sentence} solution  la réponse complète, avec l'explication
 * @property {Entry[]} help       les mots que la leçon n'a pas encore montrés
 * @property {Entry[]} [lines]    « choose » : le dialogue ou la question, avec ＿＿ à compléter
 * @property {Entry[]} [options]  « choose » : la première est la bonne ; `fr` est facultatif
 */

const MINIMUM_OPTIONS = 2;

const toOptions = (values) =>
  (Array.isArray(values) ? values : []).map(toEntry).filter(({ zh, py }) => zh && py);

function toBookExercise(value) {
  const base = {
    type: value?.type,
    task: text(value?.task),
    after: Number(value?.after),
    solution: toSentence(value?.solution),
    help: toEntries(value?.help),
  };
  if (base.type !== 'choose') return base;
  return { ...base, lines: toEntries(value.lines), options: toOptions(value.options) };
}

function isUsable({ type, task, after, solution, lines, options }, sentenceCount) {
  if (!task || !solution.zh || !solution.py || !solution.fr) return false;
  if (!Number.isInteger(after) || after < 0 || after >= sentenceCount) return false;
  return type === 'build' || Boolean(lines?.length && options.length >= MINIMUM_OPTIONS);
}

/** @returns {BookExercise[]} */
export const toBookExercises = (values, sentenceCount) =>
  (Array.isArray(values) ? values : [])
    .map(toBookExercise)
    .filter((exercise) => isUsable(exercise, sentenceCount));

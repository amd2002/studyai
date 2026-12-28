/** Contrôle des cours gardés hors du dépôt : node scripts/check-course.js cours.json… */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDigest } from '../js/core/digest.js';
import { checkCourse } from './course-quality.js';

/** Écrit la valeur comme Postgres affiche un `jsonb` : clés par longueur, puis par ordre alphabétique. */
function toJsonbText(value) {
  if (Array.isArray(value)) return `[${value.map(toJsonbText).join(', ')}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const keys = Object.keys(value).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  return `{${keys.map((key) => `"${key}": ${toJsonbText(value[key])}`).join(', ')}}`;
}

/** À comparer avec `md5(data::text)` dans Supabase, pour savoir si la copie est exacte. */
const fingerprint = (course) => createHash('md5').update(toJsonbText(course)).digest('hex');

const count = (list) => list.reduce((sum, { length }) => sum + length, 0);

function describe(course) {
  if (isDigest(course)) {
    const { lessons } = course;
    return `${lessons.length} leçons, ${count(lessons.map((l) => l.words))} mots, ${count(lessons.map((l) => l.grammar))} points de grammaire`;
  }
  const { sentences, words, grammar, hanzi, exercises = [] } = course;
  return `${sentences.length} phrases, ${words.length} mots, ${grammar.length} points de grammaire, ${hanzi.length} caractères à morceaux, ${exercises.length} exercices du livre`;
}

for (const path of process.argv.slice(2)) {
  const course = JSON.parse(readFileSync(path, 'utf8'));
  checkCourse(course);
  console.log(`${course.id} : ${describe(course)}`);
  console.log(`md5 : ${fingerprint(course)}`);
}

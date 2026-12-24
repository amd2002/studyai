/** Contrôle des cours gardés hors du dépôt : node scripts/check-course.js cours.json… */
import { readFileSync } from 'node:fs';
import { checkCourse } from './course-quality.js';

for (const path of process.argv.slice(2)) {
  const course = JSON.parse(readFileSync(path, 'utf8'));
  checkCourse(course);
  const { sentences, words, grammar, hanzi, exercises = [] } = course;
  console.log(
    `${course.id} : ${sentences.length} phrases, ${words.length} mots, ${grammar.length} points de grammaire, ${hanzi.length} caractères à morceaux, ${exercises.length} exercices du livre`,
  );
}

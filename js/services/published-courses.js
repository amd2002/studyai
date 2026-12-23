import { parseCourse } from '../core/course.js';

/**
 * Cours préparés dans une conversation avec Claude et déposés dans `courses.json`.
 * Seulement hors de Claude : dans Claude, l'app crée les cours elle-même.
 *
 * @returns {Promise<import('../core/course.js').Course[]>}
 */
export async function fetchPublishedCourses() {
  const response = await fetch('courses.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Cours indisponibles (${response.status})`);
  const courses = await response.json();
  return courses.map((raw) => parseCourse(raw, raw?.id)).filter(Boolean);
}

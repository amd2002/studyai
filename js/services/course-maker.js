import { COURSE_PROMPT, newCourseId, parseCourse } from '../core/course.js';
import { useCapability } from './claude.js';

/** Demande à Claude de transformer une leçon (texte ou photos) en cours. */
const MAX_TEXT_LENGTH = 12000;
const DEFAULT_MAX_PHOTOS = 4;

const MESSAGES = {
  cancelled: 'Arrêté.',
  not_granted: 'Tu dois autoriser cette page à utiliser Claude pour créer un cours.',
  rate_limited: 'Limite d’utilisation atteinte. Réessaie plus tard.',
  image_rejected: 'Une photo est refusée. Essaie en JPEG ou fais une capture d’écran.',
  too_little_content:
    'Je n’ai pas trouvé assez de phrases. Ajoute du texte ou une photo plus nette.',
};
const DEFAULT_MESSAGE = 'Ça n’a pas marché. Réessaie, ou envoie une partie plus courte.';

let sample = null;
let maxPhotos = 0;

export async function initCourseMaker() {
  sample = await useCapability('sample');
  const limits = await sample?.limits().catch(() => null);
  const allowed = limits?.images ? (limits.images.maxCount ?? DEFAULT_MAX_PHOTOS) : 0;
  maxPhotos = Math.min(allowed, DEFAULT_MAX_PHOTOS);
}

export const canMakeCourses = () => Boolean(sample);
export const getMaxPhotos = () => maxPhotos;
export const explainError = (error) => MESSAGES[error?.code] ?? DEFAULT_MESSAGE;

/** @returns {Promise<import('../core/course.js').Course>} */
export async function makeCourse({ text, photos, signal, onProgress }) {
  const lesson = text
    ? `Leçon :\n${text.slice(0, MAX_TEXT_LENGTH)}`
    : 'La leçon est dans les photos.';
  const raw = await sample.json(`${COURSE_PROMPT}\n\n${lesson}`, {
    signal,
    cache: false,
    onText: ({ text: answer }) => onProgress(answer.match(/"zh"/g)?.length ?? 0),
    ...(photos.length && { images: photos }),
  });
  const course = parseCourse(raw, newCourseId());
  if (!course) throw { code: 'too_little_content' };
  return course;
}

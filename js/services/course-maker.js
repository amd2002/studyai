import { COURSE_PROMPT, newCourseId, parseCourse } from '../core/course.js';
import { useCapability } from './claude.js';
import { preparePhoto } from './photos.js';

/** Demande à Claude de transformer une leçon (texte ou photos) en cours. */
export const MAX_PHOTOS = 4;
const MAX_TEXT_LENGTH = 12000;

const MESSAGES = {
  cancelled: 'Arrêté.',
  not_available: 'Claude n’est pas disponible ici. Ouvre l’app dans Claude, connecté à ton compte.',
  not_granted: 'Tu dois autoriser cette page à utiliser Claude pour créer un cours.',
  sampling_disabled: 'Claude n’est pas disponible sur ce compte.',
  images_unavailable: 'Les photos ne passent pas ici. Colle le texte de la leçon.',
  rate_limited: 'Limite d’utilisation de Claude atteinte. Réessaie plus tard.',
  session_expired: 'Ta session Claude a expiré. Reconnecte-toi, puis réessaie.',
  image_rejected: 'Une photo est refusée. Reprends-la, ou fais une capture d’écran.',
  too_little_content: 'Je n’ai pas trouvé assez de phrases. Prends une photo plus nette.',
};
const DEFAULT_MESSAGE = 'Ça n’a pas marché. Vérifie ta connexion et réessaie.';

/** Claude peut mettre plusieurs secondes à répondre présent : on attend au moment d'en avoir besoin. */
export const isInsideClaude = () => Boolean(globalThis.claude);
export const explainError = (error) => MESSAGES[error?.code] ?? DEFAULT_MESSAGE;

/** @returns {Promise<import('../core/course.js').Course>} */
export async function makeCourse({ text, photos, signal, onProgress }) {
  const sample = await useCapability('sample');
  if (!sample) throw { code: 'not_available' };
  const images = await Promise.all(photos.map(preparePhoto));
  if (signal.aborted) throw { code: 'cancelled' };

  const lesson = [
    images.length && 'La leçon est dans les photos.',
    text && `Texte de la leçon :\n${text.slice(0, MAX_TEXT_LENGTH)}`,
  ];
  const raw = await sample.json([COURSE_PROMPT, ...lesson.filter(Boolean)].join('\n\n'), {
    signal,
    cache: false,
    onText: ({ text: answer }) => onProgress(answer.match(/"zh"/g)?.length ?? 0),
    ...(images.length && { images }),
  });
  const course = parseCourse(raw, newCourseId());
  if (!course) throw { code: 'too_little_content' };
  return course;
}

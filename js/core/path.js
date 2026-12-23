/**
 * Le parcours d'un cours : l'ordre des leçons et des coffres.
 * Les numéros de leçon sont enregistrés dans la progression : ne pas les changer.
 */
export const LESSON = Object.freeze({
  WORDS_1: 0,
  WORDS_2: 1,
  SENTENCES: 2,
  GRAMMAR: 3,
  LISTENING: 4,
  SUMMARY: 5,
  WRITING: 6,
});

export const LESSON_INFO = {
  [LESSON.WORDS_1]: { name: 'Mots 1', sign: '字' },
  [LESSON.WORDS_2]: { name: 'Mots 2', sign: '词' },
  [LESSON.SENTENCES]: { name: 'Phrases', sign: '句' },
  [LESSON.GRAMMAR]: { name: 'Grammaire', sign: '法' },
  [LESSON.LISTENING]: { name: 'Écoute', sign: '听' },
  [LESSON.SUMMARY]: { name: 'Bilan', sign: '考' },
  [LESSON.WRITING]: { name: 'Écriture', sign: '写' },
};

const lesson = (number) => ({ type: 'lesson', number });

export const PATH = [
  lesson(LESSON.WORDS_1),
  lesson(LESSON.WORDS_2),
  lesson(LESSON.WRITING),
  { type: 'chest', key: 'c0', requires: [LESSON.WORDS_1, LESSON.WORDS_2, LESSON.WRITING] },
  lesson(LESSON.SENTENCES),
  lesson(LESSON.GRAMMAR),
  lesson(LESSON.LISTENING),
  lesson(LESSON.SUMMARY),
  {
    type: 'chest',
    key: 'c1',
    requires: [LESSON.SENTENCES, LESSON.GRAMMAR, LESSON.LISTENING, LESSON.SUMMARY],
  },
];

export const stepId = (courseId, step) => `${courseId}-${step}`;

export const isChestReady = (progress, courseId, chest) =>
  chest.requires.every((number) => progress.done[stepId(courseId, number)]);

/** Première leçon non faite, dans l'ordre du parcours ; null si tout est fini. */
export function nextLessonId(progress, courses) {
  for (const course of courses) {
    for (const step of PATH) {
      if (step.type !== 'lesson') continue;
      const id = stepId(course.id, step.number);
      if (!progress.done[id]) return id;
    }
  }
  return null;
}

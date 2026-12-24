const BASE_XP = 10;
const PERFECT_BONUS = 5;
/** Toutes les 5 bonnes réponses de suite, on fête la série. */
const COMBO_LENGTH = 5;

/** Avancement dans une leçon. Un exercice raté revient à la fin, précédé de sa fiche. */
export class Session {
  constructor({
    exercises,
    lessonId = null,
    dailyStep = null,
    index = 0,
    mistakes = 0,
    streak = 0,
  }) {
    this.exercises = [...exercises];
    this.lessonId = lessonId;
    this.dailyStep = dailyStep;
    this.index = index;
    this.mistakes = mistakes;
    /** Bonnes réponses de suite. */
    this.streak = streak;
    /** @type {boolean | null} null tant que l'exercice n'est pas corrigé */
    this.result = null;
  }

  get current() {
    return this.exercises[this.index] ?? null;
  }

  get isFinished() {
    return this.index >= this.exercises.length;
  }

  get ratio() {
    return this.exercises.length ? this.index / this.exercises.length : 1;
  }

  get hasQuestions() {
    return this.exercises.some(({ kind }) => kind !== 'learn');
  }

  get xp() {
    return BASE_XP + (this.mistakes || !this.hasQuestions ? 0 : PERFECT_BONUS);
  }

  answer(correct) {
    this.result = correct;
    this.streak = correct ? this.streak + 1 : 0;
  }

  get isCombo() {
    return this.streak > 0 && this.streak % COMBO_LENGTH === 0;
  }

  advance() {
    if (this.result === false) {
      this.mistakes++;
      const { refresher } = this.current;
      this.exercises.push(...(refresher ? [refresher] : []), Session.retryOf(this.current));
    }
    this.result = null;
    this.index++;
  }

  static retryOf(exercise) {
    const retry = { ...exercise, isRetry: true };
    return exercise.kind === 'write'
      ? { ...retry, withModel: true, startAt: 0, prompt: 'On le réécrit ensemble' }
      : retry;
  }

  toJSON() {
    const { exercises, lessonId, dailyStep, index, mistakes, streak } = this;
    return { exercises, lessonId, dailyStep, index, mistakes, streak };
  }
}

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
    round = null,
    index = 0,
    mistakes = 0,
    missed = 0,
    streak = 0,
  }) {
    this.exercises = [...exercises];
    this.lessonId = lessonId;
    this.dailyStep = dailyStep;
    /** Partie du résumé : { digestId, number }. */
    this.round = round;
    this.index = index;
    this.mistakes = mistakes;
    /** Questions ratées du premier coup. */
    this.missed = missed;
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

  /** Réponses justes du premier coup, sur le nombre de questions à choix. */
  get score() {
    const total = this.exercises.filter(
      ({ kind, isRetry }) => kind === 'choice' && !isRetry,
    ).length;
    return { right: total - this.missed, total };
  }

  /** Dans une partie du résumé, un mot raté le reste : trouver ensuite son ton ne suffit pas. */
  staysMissed(word) {
    return (
      this.round !== null &&
      this.exercises.some(({ isRetry, practises }) => isRetry && practises === word)
    );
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
      if (!this.current.isRetry) this.missed++;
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
    const { exercises, lessonId, dailyStep, round, index, mistakes, missed, streak } = this;
    return { exercises, lessonId, dailyStep, round, index, mistakes, missed, streak };
  }
}

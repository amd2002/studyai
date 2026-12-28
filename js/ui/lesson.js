import { LAST_COPY } from '../core/exercises.js';
import { completeDailyPart } from '../core/daily.js';
import { paperHomework } from '../core/homework.js';
import { addXp, completeStep, review } from '../core/progress.js';
import { Session } from '../core/session.js';
import {
  canListen,
  isMuted,
  isSoundWaiting,
  mute,
  speak,
  stop,
  unmute,
} from '../services/audio.js';
import { playEffect } from '../services/effects.js';
import { getCourses, getNotes, getProgress, saveLocally, saveProgress } from '../services/store.js';
import { confetti, entry, listenButton } from './components.js';
import { assemble } from './exercises/assemble.js';
import { choice } from './exercises/choice.js';
import { grammar } from './exercises/grammar.js';
import { learn } from './exercises/learn.js';
import { order } from './exercises/order.js';
import { pairs } from './exercises/pairs.js';
import { preview } from './exercises/preview.js';
import { recall } from './exercises/recall.js';
import { story } from './exercises/story.js';
import { write } from './exercises/write.js';
import { roundSummary } from './digest.js';
import { homeworkSection, mountHomework } from './homework.js';
import { html } from './html.js';
import { mascot } from './mascot.js';
import { hideOverlay, setPrimary, showFeedback, showScreen } from './overlay.js';
import { streakLabel } from './labels.js';
import { toast } from './toast.js';

/**
 * Déroulé d'une leçon. Chaque type d'exercice a son module { action, render, mount }.
 * Pour en ajouter un : créer le module, puis l'inscrire ici.
 */
const VIEWS = { preview, story, assemble, learn, choice, order, pairs, grammar, write, recall };
const PRAISE = ['Bien joué', 'Exact', 'C’est ça'];
const CONFIRM_CLOSE_MS = 4000;
/** La voix attend la fin du carillon, pour que les deux restent clairs. */
const VOICE_DELAY_MS = 450;

/** @type {Session | null} */
let session = null;
let onExit = () => {};
let onNextRound = () => {};
let closeRequestedAt = 0;

export const currentSession = () => session;

/** Pour reprendre après un rechargement ; null s'il n'y a rien à reprendre. */
export const saveSession = () => (session && !session.isFinished ? session.toJSON() : null);

/** Réaffiche l'exercice en cours, par exemple quand le son disparaît. */
export function refreshExercise() {
  if (session && !session.isFinished && session.result === null) showExercise();
}

/**
 * `lessonId` : leçon du parcours. `dailyStep` : étape de la séance du jour.
 * `round` : partie du résumé, { digestId, number } ; `onNext` lance la suivante.
 */
export function startLesson({ exercises, lessonId, dailyStep, round, onClose, onNext }) {
  if (isSoundWaiting()) toast('Pour écouter le chinois, active le son en haut à droite.');
  runSession(new Session({ exercises, lessonId, dailyStep, round }), { onClose, onNext });
}

export function resumeLesson(saved, { onClose, onNext }) {
  runSession(new Session(saved), { onClose, onNext });
}

function runSession(newSession, { onClose, onNext }) {
  session = newSession;
  onExit = onClose;
  onNextRound = onNext;
  closeRequestedAt = 0;
  unmute(); // « Je ne peux pas écouter » vaut pour une leçon, pas pour toujours.
  showExercise();
}

function exit() {
  if (session && !session.isFinished) saveProgress();
  session = null;
  stop();
  hideOverlay();
  onExit();
}

function requestClose() {
  const isConfirmed = Date.now() - closeRequestedAt < CONFIRM_CLOSE_MS;
  if (session.index === 0 || isConfirmed) return exit();
  closeRequestedAt = Date.now();
  return toast('Appuie encore sur × pour quitter la leçon.');
}

const themeOf = ({ round }) => (round ? 'violet' : undefined);

const heading = ({ label, prompt = 'Point de grammaire' }) =>
  label ? html`<p class="tag">${label}</p>` : html`<p class="prompt">${prompt}</p>`;

/** En bas de l'écran, loin des réponses. Rien si l'appareil n'a pas de voix chinoise. */
function soundSwitch() {
  if (!canListen() && !isMuted()) return null;
  return html`<button class="button-link sound-switch" data-action="switch-sound">
    ${isMuted() ? 'Remettre le son' : 'Je ne peux pas écouter'}
  </button>`;
}

function switchSound() {
  if (isMuted()) unmute();
  else mute();
  showExercise();
}

const contextNote = ({ isRetry, fromOldCourse }) => {
  if (isRetry) return html`<p class="pinyin">On reprend celle-ci</p>`;
  if (fromOldCourse) return html`<p class="pinyin">Révision d’un ancien cours</p>`;
  return null;
};

function recordAnswer(collection, key, correct) {
  const memories = getProgress()[collection];
  memories[key] = review(memories[key], correct);
}

function countCopy(char) {
  const { copied } = getProgress();
  copied[char] = (copied[char] ?? 0) + 1;
}

/** Seule la première tentative compte : la reprise vient juste après la correction. */
function recordResult(exercise, correct) {
  if (exercise.isRetry) return;
  if (exercise.practises && !(correct && session.staysMissed(exercise.practises)))
    recordAnswer('words', exercise.practises, correct);
  if (exercise.understands) recordAnswer('phrases', exercise.understands, correct);
  if (exercise.kind === 'write' && !exercise.withModel) recordAnswer('hz', exercise.char, correct);
  if (exercise.copy === LAST_COPY) countCopy(exercise.char);
}

/** La bonne réponse, à réécouter. Après une erreur, on explique aussi pourquoi. */
const correction = (reveal, isCorrect) =>
  html`<div class="correction">
      <div>${entry(reveal, 'small')}</div>
      ${listenButton(reveal.zh)}
    </div>
    ${!isCorrect && reveal.note && html`<p class="why"><b>Pourquoi ?</b> ${reveal.note}</p>`}`;

function playResult({ result, isCombo, streak }) {
  if (!result) playEffect('failure');
  else if (isCombo) playEffect('combo');
  else playEffect('success', { streak });
}

const resultTitle = ({ result, isCombo, streak, index }) => {
  if (!result) return 'Pas encore';
  return isCombo ? `${streak} bonnes réponses de suite !` : PRAISE[index % PRAISE.length];
};

function showExercise() {
  const running = session;
  const exercise = running.current;
  const view = VIEWS[exercise.kind];
  const shown = canListen() ? exercise : { ...exercise, ...exercise.withoutSound };
  let check = null;

  const isCurrent = () => session === running && running.current === exercise;

  const advance = () => {
    if (running.result !== null) recordResult(exercise, running.result);
    running.advance();
    saveLocally();
    if (running.isFinished) showSummary();
    else showExercise();
  };

  /** L'élève s'est noté lui-même : pas de correction à montrer. */
  const grade = (correct) => {
    if (!isCurrent() || running.result !== null) return;
    running.answer(correct);
    playResult(running);
    advance();
  };

  const resolve = (correct) => {
    if (!isCurrent() || running.result !== null) return;
    running.answer(correct);
    playResult(running);
    const face = root.querySelector('.speech .mascot');
    if (face) face.outerHTML = String(mascot(correct ? 'happy' : 'sad'));
    showFeedback({
      correct,
      content: html`<p class="feedback-title">${resultTitle(running)}</p>
        ${correction(exercise.reveal, correct)}`,
    });
    setPrimary({ label: 'Continuer', enabled: true });
    if (exercise.stimulus?.listen) return;
    setTimeout(() => isCurrent() && speak(exercise.reveal.zh), VOICE_DELAY_MS);
  };

  const root = showScreen({
    content: html`${contextNote(exercise)} ${heading(shown)} ${view.render(shown)}
    ${exercise.withoutSound && soundSwitch()}`,
    progress: running.ratio,
    action: view.action,
    theme: themeOf(running),
    onPrimary: () => {
      if (!check || running.result !== null) return advance();
      const correct = check();
      return correct === null ? undefined : resolve(correct);
    },
    onClose: requestClose,
  });
  setPrimary({ enabled: false });

  root.querySelector('[data-action="switch-sound"]')?.addEventListener('click', switchSound);
  view.mount(root, shown, {
    /** Active le bouton. `checkAnswer` : null s'il n'y a rien à corriger ; elle rend null si la note vient après. */
    ready(checkAnswer) {
      check = checkAnswer;
      setPrimary({ enabled: true });
    },
    notReady: () => setPrimary({ enabled: false }),
    resolve,
    grade,
    recordMistake: (word) => recordAnswer('words', word, false),
    skip(message) {
      if (!isCurrent()) return;
      toast(message);
      advance();
    },
  });
}

function resultLabel({ mistakes, hasQuestions }) {
  if (!hasQuestions) return 'place aux exercices';
  if (!mistakes) return 'sans aucune erreur';
  return `${mistakes} ${mistakes > 1 ? 'erreurs corrigées' : 'erreur corrigée'}`;
}

/** Une fois par séance du jour, à la dernière étape. Après chaque leçon sinon. */
function homeworkOf({ exercises, dailyStep }) {
  if (dailyStep && dailyStep.part !== 'write') return [];
  const words = [...getCourses(), ...getNotes()].flatMap((course) => course.words);
  return paperHomework(exercises, words, getProgress());
}

function showRoundSummary() {
  showScreen({
    content: html`${confetti()} ${roundSummary(session, getProgress())}`,
    progress: 1,
    action: 'Partie suivante',
    theme: themeOf(session),
    onPrimary: onNextRound,
    onClose: exit,
  });
}

function showSummary() {
  const { xp, lessonId, dailyStep } = session;
  const progress = getProgress();
  addXp(progress, xp);
  if (lessonId) completeStep(progress, lessonId);
  if (dailyStep) completeDailyPart(progress, dailyStep, getCourses());
  saveProgress();
  playEffect('finish');
  if (session.round) return showRoundSummary();
  const homework = homeworkOf(session);

  const root = showScreen({
    content: html`${confetti()}
      <div class="celebration ${homework.length ? 'has-homework' : ''}">
        ${mascot('happy')}
        <h2>${dailyStep ? 'Étape terminée' : 'Leçon terminée'}</h2>
        <p>+${xp} XP · ${resultLabel(session)}</p>
        <p>${streakLabel(progress)}</p>
      </div>
      ${homeworkSection(homework)}`,
    progress: 1,
    action: 'Continuer',
    onPrimary: exit,
    onClose: exit,
  });
  mountHomework(root);
}

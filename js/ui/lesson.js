import { addXp, completeStep, review } from '../core/progress.js';
import { Session } from '../core/session.js';
import { isSoundWaiting, speak, stop } from '../services/audio.js';
import { playEffect } from '../services/effects.js';
import { getProgress, saveLocally, saveProgress } from '../services/store.js';
import { confetti, entry } from './components.js';
import { choice } from './exercises/choice.js';
import { grammar } from './exercises/grammar.js';
import { learn } from './exercises/learn.js';
import { order } from './exercises/order.js';
import { pairs } from './exercises/pairs.js';
import { write } from './exercises/write.js';
import { html } from './html.js';
import { mascot } from './mascot.js';
import { hideOverlay, setPrimary, showFeedback, showScreen, showSecondary } from './overlay.js';
import { streakLabel } from './labels.js';
import { toast } from './toast.js';

/**
 * Déroulé d'une leçon. Chaque type d'exercice a son module { action, render, mount }.
 * Pour en ajouter un : créer le module, puis l'inscrire ici.
 */
const VIEWS = { learn, choice, order, pairs, grammar, write };
const PRAISE = ['Bien joué', 'Exact', 'C’est ça'];
const CONFIRM_CLOSE_MS = 4000;

/** @type {Session | null} */
let session = null;
let onExit = () => {};
let closeRequestedAt = 0;

export const currentSession = () => session;

/** Pour reprendre après un rechargement ; null s'il n'y a rien à reprendre. */
export const saveSession = () => (session && !session.isFinished ? session.toJSON() : null);

/** Réaffiche l'exercice en cours, par exemple quand le son disparaît. */
export function refreshExercise() {
  if (session && !session.isFinished && session.result === null) showExercise();
}

export function startLesson({ exercises, lessonId, onClose }) {
  if (isSoundWaiting()) toast('Pour écouter le chinois, active le son en haut à droite.');
  runSession(new Session({ exercises, lessonId }), onClose);
}

export function resumeLesson(saved, onClose) {
  runSession(new Session(saved), onClose);
}

function runSession(newSession, onClose) {
  session = newSession;
  onExit = onClose;
  closeRequestedAt = 0;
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

const heading = ({ label, prompt = 'Point de grammaire' }) =>
  label ? html`<p class="tag">${label}</p>` : html`<p class="prompt">${prompt}</p>`;

const contextNote = ({ isRetry, fromOldCourse }) => {
  if (isRetry) return html`<p class="pinyin">On reprend celle-ci</p>`;
  if (fromOldCourse) return html`<p class="pinyin">Révision d’un ancien cours</p>`;
  return null;
};

function recordAnswer(collection, key, correct) {
  const memories = getProgress()[collection];
  memories[key] = review(memories[key], correct);
}

/** Seule la première tentative compte : la reprise vient juste après la correction. */
function recordResult(exercise, correct) {
  if (exercise.isRetry) return;
  if (exercise.practises) recordAnswer('words', exercise.practises, correct);
  if (exercise.kind === 'write' && !exercise.withModel) recordAnswer('hz', exercise.char, correct);
}

function showExercise() {
  const running = session;
  const exercise = running.current;
  const view = VIEWS[exercise.kind];
  let check = null;

  const isCurrent = () => session === running && running.current === exercise;

  const advance = () => {
    if (running.result !== null) recordResult(exercise, running.result);
    running.advance();
    saveLocally();
    if (running.isFinished) showSummary();
    else showExercise();
  };

  const resolve = (correct) => {
    if (!isCurrent() || running.result !== null) return;
    running.answer(correct);
    playEffect(correct ? 'success' : 'failure');
    const face = root.querySelector('.speech .mascot');
    if (face) face.outerHTML = String(mascot(correct ? 'happy' : 'sad'));
    const title = correct ? PRAISE[running.index % PRAISE.length] : 'Pas encore';
    showFeedback({
      correct,
      content: html`<p class="feedback-title">${title}</p>
        ${entry(exercise.reveal, 'small')}`,
    });
    setPrimary({ label: 'Continuer', enabled: true });
    if (!correct && view.canOverride?.(exercise)) {
      showSecondary('Ma réponse est juste aussi', () => {
        running.answer(true);
        advance();
      });
    }
    if (!exercise.stimulus?.listen) speak(exercise.reveal.zh);
  };

  const root = showScreen({
    content: html`${contextNote(exercise)} ${heading(exercise)} ${view.render(exercise)}`,
    progress: running.ratio,
    action: view.action,
    onPrimary: () => (check && running.result === null ? resolve(check()) : advance()),
    onClose: requestClose,
  });
  setPrimary({ enabled: false });

  view.mount(root, exercise, {
    /** Active le bouton ; `checkAnswer` corrige, ou null s'il n'y a rien à corriger. */
    ready(checkAnswer) {
      check = checkAnswer;
      setPrimary({ enabled: true });
    },
    notReady: () => setPrimary({ enabled: false }),
    resolve,
    redraw: showExercise,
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

function showSummary() {
  const { xp, lessonId } = session;
  const progress = getProgress();
  addXp(progress, xp);
  if (lessonId) completeStep(progress, lessonId);
  saveProgress();

  showScreen({
    content: html`${confetti()}
      <div class="celebration">
        ${mascot('happy')}
        <h2>Leçon terminée</h2>
        <p>+${xp} XP · ${resultLabel(session)}</p>
        <p>${streakLabel(progress)}</p>
      </div>`,
    progress: 1,
    action: 'Continuer',
    onPrimary: exit,
    onClose: exit,
  });
}

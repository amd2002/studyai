import { buildDailyPart, dailyPlan } from './core/daily.js';
import { buildRound, findLesson } from './core/digest.js';
import { buildCopyLesson, buildLesson, buildNoteLesson, buildReview } from './core/exercises.js';
import { LESSON_INFO, missingLesson } from './core/path.js';
import { MAIN_SUBJECT } from './core/subjects.js';
import { canListen, initAudio, nextVoice, speak } from './services/audio.js';
import { playEffect, toggleEffects } from './services/effects.js';
import { read, write } from './services/local-storage.js';
import { initReminders } from './services/reminders.js';
import { selectSubject } from './services/selected-subject.js';
import { preloadStrokes } from './services/strokes.js';
import { fetchPublishedCourses } from './services/published-courses.js';
import { watchUpdates } from './services/updates.js';
import {
  findCourse,
  getCourses,
  getDigests,
  getNotes,
  getProgress,
  initStore,
  onChange,
  receiveCourses,
  syncAccount,
} from './services/store.js';
import { leaveAccount, openSignIn } from './ui/account.js';
import { openAddCourse } from './ui/add-course.js';
import { openChest } from './ui/chest.js';
import { openCourseReader } from './ui/course-reader.js';
import { openDigestReader } from './ui/digest.js';
import { renderHome } from './ui/home.js';
import { refreshExercise, resumeLesson, saveSession, startLesson } from './ui/lesson.js';
import { switchReminders } from './ui/reminders.js';
import { toast } from './ui/toast.js';

let activeTab = 'path';

const UPDATED_KEY = 'studyai-zh-updated';
let hasUpdate = false;

/** Recharge l'app sur sa nouvelle version, mais jamais au milieu d'une leçon. */
function applyUpdate() {
  if (!hasUpdate || !document.getElementById('overlay').hidden) return;
  write(UPDATED_KEY, 'oui');
  location.reload();
}

function announceUpdate() {
  if (read(UPDATED_KEY) !== 'oui') return;
  write(UPDATED_KEY, '');
  toast('App mise à jour.');
}

function refresh() {
  renderHome(activeTab);
  applyUpdate();
}
const context = () => ({
  courses: [...getCourses(), ...getNotes()],
  progress: getProgress(),
  canListen: canListen(),
});

const preloadCharacters = (exercises) =>
  preloadStrokes(exercises.map(({ char, hanzi }) => char ?? hanzi?.char).filter(Boolean));

function openDailyPart() {
  const book = getCourses().filter(({ subject }) => subject === MAIN_SUBJECT);
  const bookContext = { ...context(), courses: book };
  const { next } = dailyPlan(bookContext);
  const exercises = buildDailyPart(next, bookContext);
  preloadCharacters(exercises);
  startLesson({ exercises, dailyStep: next, onClose: refresh });
}

function openLesson(lessonId) {
  const separator = lessonId.lastIndexOf('-');
  const course = findCourse(lessonId.slice(0, separator));
  const number = Number(lessonId.slice(separator + 1));
  const missing = missingLesson(getProgress(), course.id, number);
  if (missing !== null) {
    toast(
      `Commence par « ${LESSON_INFO[missing].name} » : tu apprends d’abord, les questions après.`,
    );
    return;
  }
  const exercises = buildLesson(course, number, context());
  preloadCharacters(exercises);
  startLesson({
    exercises,
    lessonId,
    onClose: refresh,
  });
}

function openCopy(courseId) {
  const exercises = buildCopyLesson(findCourse(courseId), getProgress());
  preloadCharacters(exercises);
  startLesson({ exercises, lessonId: null, onClose: refresh });
}

/** Une partie du résumé du prof. `round` : { digestId, number }. */
function playRound(round) {
  const lesson = findLesson(findCourse(round.digestId), round.number);
  startLesson({
    exercises: buildRound(lesson, context()),
    round,
    onClose: refresh,
    onNext: () => playRound(round),
  });
}

const openNote = (noteId) =>
  openCourseReader(noteId, {
    onClose: refresh,
    onCopy: () => openCopy(noteId),
    onPractise: (note) =>
      startLesson({
        exercises: buildNoteLesson(note, context()),
        lessonId: null,
        onClose: refresh,
      }),
  });

const openDigestLesson = (round) =>
  openDigestReader(findLesson(findCourse(round.digestId), round.number), {
    onClose: refresh,
    onPlay: () => playRound(round),
  });

function showCourse(courseId) {
  activeTab = 'path';
  selectSubject(findCourse(courseId)?.subject);
  refresh();
  document.getElementById(`course-${courseId}`)?.scrollIntoView();
}

/** « Bonjour, on apprend le chinois ensemble. » */
const VOICE_SAMPLE = '你好，我们一起学中文。';

const addCourse = () =>
  openAddCourse({
    onClose: refresh,
    onSearch: searchCourses,
    onAdded: ({ id }) => openCourseReader(id, { onClose: () => showCourse(id) }),
  });

function selectTab(tab) {
  activeTab = tab;
  refresh();
  scrollTo(0, 0);
}

function openSubject(id) {
  selectSubject(id);
  refresh();
  scrollTo(0, 0);
}

const HOME_ACTIONS = {
  daily: openDailyPart,
  add: addCourse,
  review: () =>
    startLesson({ exercises: buildReview(context()), lessonId: null, onClose: refresh }),
  'sign-in': () => openSignIn({ onClose: refresh }),
  'sign-out'() {
    leaveAccount();
    syncAccount().finally(refresh);
  },
  reminders: () => switchReminders().finally(refresh),
  effects() {
    toggleEffects();
    playEffect('success');
    refresh();
  },
  voice() {
    nextVoice();
    refresh();
    speak(VOICE_SAMPLE);
  },
};

function handleHomeClick(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const { lesson, chest, course, read, note, goto, copy, subject, action } = button.dataset;
  const { digest, play, rules } = button.dataset;
  if (lesson) openLesson(lesson);
  else if (chest) openChest(course, chest, { onClose: refresh });
  else if (read) openCourseReader(read, { onClose: refresh });
  else if (note) openNote(note);
  else if (play) playRound({ digestId: digest, number: Number(play) });
  else if (rules) openDigestLesson({ digestId: digest, number: Number(rules) });
  else if (goto) showCourse(goto);
  else if (copy) openCopy(copy);
  else if (subject) openSubject(subject);
  else HOME_ACTIONS[action]?.();
}

/** Tous les boutons « Écouter », sur tous les écrans. */
function handleSpeakClick(event) {
  const button = event.target.closest('[data-speak]');
  if (!button) return;
  button.classList.add('is-playing');
  speak(button.dataset.speak).finally(() => button.classList.remove('is-playing'));
}

/** Un petit clic à chaque carte touchée dans un exercice. */
function handleCardClick(event) {
  if (event.target.closest('.card-button, .slot')) playEffect('tap');
}

/** Garde les tracés de tous les cours, publics ou privés, pour écrire sans réseau. */
const preloadCourseStrokes = () =>
  preloadStrokes(context().courses.flatMap(({ words }) => words.flatMap(({ zh }) => [...zh])));

/** Cherche partout : sur le site et sur le compte. @returns {Promise<number>} nouveaux cours et notes */
async function searchCourses() {
  const all = () => [...context().courses, ...getDigests()];
  const known = new Set(all().map(({ id }) => id));
  await Promise.all([receivePublishedCourses(), syncAccount()]);
  const received = all().filter(({ id }) => !known.has(id));
  if (received.length) toast(receivedMessage(received.length));
  return received.length;
}

const receivedMessage = (count) => (count > 1 ? `${count} nouveautés reçues.` : 'Nouveauté reçue.');

/** Hors de Claude : récupère les cours publiés sur le site. */
async function receivePublishedCourses() {
  const received = receiveCourses(await fetchPublishedCourses());
  if (received.length) {
    selectSubject(received[0].subject);
    refresh();
    toast(receivedMessage(received.length));
  }
  preloadCourseStrokes();
}

function start(saved) {
  document.getElementById('home').addEventListener('click', handleHomeClick);
  document.getElementById('tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('button')?.dataset.tab;
    if (tab === 'add') addCourse();
    else if (tab) selectTab(tab);
  });
  document.addEventListener('click', handleSpeakClick);
  document.addEventListener('click', handleCardClick);

  onChange(refresh);
  initStore();
  initAudio({
    soundSlot: document.getElementById('sound-slot'),
    onMessage: toast,
    onLost: refreshExercise,
  });
  refresh();
  if (saved?.session) {
    const { session } = saved;
    resumeLesson(session, { onClose: refresh, onNext: () => playRound(session.round) });
  }
}

/** Dans Claude, une mise à jour recharge la page : on garde la leçon en cours. */
const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ session: saveSession() }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);

/** Hors de Claude, l'app s'installe et marche sans connexion. */
if (!globalThis.claude) {
  onChange(preloadCourseStrokes);
  receivePublishedCourses().catch(() => {});
  announceUpdate();
  watchUpdates({
    onNewCourses: receivePublishedCourses,
    onPageReady: () => {
      hasUpdate = true;
      applyUpdate();
    },
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  initReminders()
    .then(refresh)
    .catch(() => {});
}

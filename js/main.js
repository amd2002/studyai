import { buildLesson, buildReview } from './core/exercises.js';
import { canListen, initAudio, speak } from './services/audio.js';
import { initCourseMaker } from './services/course-maker.js';
import { toggleEffects } from './services/effects.js';
import { findCourse, getCourses, getProgress, initStore, onChange } from './services/store.js';
import { openAddCourse } from './ui/add-course.js';
import { openChest } from './ui/chest.js';
import { openCourseReader } from './ui/course-reader.js';
import { renderHome } from './ui/home.js';
import { currentSession, resumeLesson, startLesson } from './ui/lesson.js';
import { toast } from './ui/toast.js';

let activeTab = 'path';

const refresh = () => renderHome(activeTab);
const context = () => ({
  courses: getCourses(),
  progress: getProgress(),
  canListen: canListen(),
});

function openLesson(lessonId) {
  const separator = lessonId.lastIndexOf('-');
  const course = findCourse(lessonId.slice(0, separator));
  const number = Number(lessonId.slice(separator + 1));
  startLesson({
    exercises: buildLesson(course, number, context()),
    lessonId,
    onClose: refresh,
  });
}

function selectTab(tab) {
  if (tab === 'add') {
    openAddCourse({
      onClose: refresh,
      onAdded: (course) => openCourseReader(course.id, { onClose: refresh }),
    });
    return;
  }
  activeTab = tab;
  refresh();
  scrollTo(0, 0);
}

function handleHomeClick(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const { lesson, chest, course, read, action } = button.dataset;
  if (lesson) openLesson(lesson);
  else if (chest) openChest(course, chest, { onClose: refresh });
  else if (read) openCourseReader(read, { onClose: refresh });
  else if (action === 'review') {
    startLesson({ exercises: buildReview(context()), lessonId: null, onClose: refresh });
  } else if (action === 'effects') {
    toggleEffects();
    refresh();
  }
}

/** Tous les boutons « Écouter », sur tous les écrans. */
function handleSpeakClick(event) {
  const button = event.target.closest('[data-speak], [data-speak-slowly]');
  if (!button) return;
  const { speak: text, speakSlowly } = button.dataset;
  speak(text ?? speakSlowly, { slow: speakSlowly !== undefined });
}

function start(saved) {
  document.getElementById('home').addEventListener('click', handleHomeClick);
  document.getElementById('tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('button')?.dataset.tab;
    if (tab) selectTab(tab);
  });
  document.addEventListener('click', handleSpeakClick);

  onChange(refresh);
  initStore();
  initAudio({ onUnavailable: toast });
  initCourseMaker();
  refresh();
  if (saved?.session) resumeLesson(saved.session, refresh);
}

/** Dans Claude, une mise à jour recharge la page : on garde la leçon en cours. */
const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ session: currentSession()?.toJSON() ?? null }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);

/** Hors de Claude, l'app s'installe et marche sans connexion. */
if (!globalThis.claude && 'serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

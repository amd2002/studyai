import { dayKey } from '../core/dates.js';
import { LESSON_INFO, isChestReady, nextLessonId, pathOf, stepId } from '../core/path.js';
import { lessonNumber } from '../core/lesson-order.js';
import { copyCount } from '../core/exercises.js';
import { DAILY_GOAL, countAcquired, isDue, streak } from '../core/progress.js';
import { uniqueBy } from '../core/random.js';
import { MAIN_SUBJECT, SUBJECTS } from '../core/subjects.js';
import { voiceName } from '../services/audio.js';
import { effectsEnabled } from '../services/effects.js';
import { getSelectedSubject } from '../services/selected-subject.js';
import { getCourses, getNotes, getProgress, getSyncStatus } from '../services/store.js';
import { entry, speechBubble } from './components.js';
import { dailyCard } from './daily.js';
import { digestTab } from './digest.js';
import { html } from './html.js';
import { remindersSection } from './reminders.js';
import { TAB_ICONS, bookIcon, chestIcon } from './icons.js';
import { accountSection } from './account.js';
import { streakUnit } from './labels.js';
import { mascot } from './mascot.js';
import { notesSection } from './notes.js';

/** Écran d'accueil et ses onglets. Affichage seulement : les actions sont dans main.js. */
const TABS = [
  { id: 'path', name: 'Parcours' },
  { id: 'digest', name: 'Résumé' },
  { id: 'words', name: 'Mots' },
  { id: 'add', name: 'Ajouter' },
  { id: 'profile', name: 'Profil' },
];
const STEP_HEIGHT = 162;
/** Position horizontale (%) de chaque étape : c'est ce qui fait serpenter le parcours. */
const STEP_POSITIONS = [50, 68, 74, 60, 38, 26, 32, 50, 66, 50, 34];
const STRENGTH_BARS = [1, 2, 3, 4, 5];
const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const SYNC_LABELS = {
  local: 'Progression gardée sur cet appareil.',
  synced: 'Progression sauvegardée sur ton compte.',
  error: 'La sauvegarde sur ton compte a échoué. Ta progression reste sur cet appareil.',
};

/* ---------- Parcours ---------- */

function lessonStep(id, step, progress, isNext) {
  const { name, sign } = LESSON_INFO[step.number];
  const state = [progress.done[id] && 'is-done', isNext && 'is-next'].filter(Boolean).join(' ');
  return {
    className: `step ${state}`,
    data: html`data-lesson="${id}"`,
    content: html`${isNext && html`<em>Commencer</em>`} <i lang="zh" aria-hidden="true">${sign}</i
      ><span>${name}</span>`,
  };
}

function chestStep(id, step, courseId, progress) {
  const isOpen = Boolean(progress.done[id]);
  const isReady = isChestReady(progress, courseId, step);
  const state = isOpen ? '' : isReady ? 'is-ready' : 'is-closed';
  const label = isOpen ? 'Ouvert' : isReady ? 'Ouvre-moi' : 'Coffre';
  return {
    className: `step chest ${state}`,
    data: html`data-chest="${step.key}" data-course="${courseId}"`,
    content: html`${chestIcon(isOpen)}<span>${label}</span>`,
  };
}

function coursePath(course, courseIndex, theme, progress, nextId) {
  const isMirrored = courseIndex % 2 === 1;
  const number = lessonNumber(course);
  const copies = copyCount(course, progress);
  const path = pathOf(course);
  const steps = path.map((step, i) => {
    const isLesson = step.type === 'lesson';
    const id = stepId(course.id, isLesson ? step.number : step.key);
    const { className, data, content } = isLesson
      ? lessonStep(id, step, progress, id === nextId)
      : chestStep(id, step, course.id, progress);
    const left = isMirrored ? 100 - STEP_POSITIONS[i] : STEP_POSITIONS[i];
    return html`<button class="${className}" style="left:${left}%;top:${i * STEP_HEIGHT}px" ${data}>
      ${content}
    </button>`;
  });

  return html`<section id="course-${course.id}" class="theme-${theme}">
    <div class="course-banner">
      <div>
        ${number !== null && html`<p class="lesson-number">Leçon ${number}</p>`}
        <h2>${course.title.fr}</h2>
        <p lang="zh">${course.title.zh}</p>
        <p class="pinyin">${course.title.py}</p>
      </div>
      <button data-read="${course.id}" aria-label="Relire le cours">${bookIcon}</button>
    </div>
    <button class="button-outline is-wide" data-copy="${course.id}">
      Tracer au doigt · ${copies.done} sur ${copies.total}
    </button>
    <div class="path" style="height:${path.length * STEP_HEIGHT}px">
      ${steps}
      <div class="path-mascot ${isMirrored ? 'is-right' : ''}">
        ${mascot(isMirrored ? 'happy' : 'idle')}
      </div>
    </div>
  </section>`;
}

const subjectButton = ({ id, theme, name }, isSelected) =>
  html`<button
    class="theme-${theme}"
    data-subject="${id}"
    ${isSelected && html`aria-current="true"`}
  >
    <b lang="zh">${name.zh}</b><small>${name.py}</small><span>${name.fr}</span>
  </button>`;

const subjectBook = ({ theme, book }) =>
  html`<div class="subject-book theme-${theme}">
    <p class="subject-title" lang="zh">${book.zh}</p>
    <p class="pinyin">${book.py}</p>
    <p>${book.fr}</p>
  </div>`;

/** Accès direct à chaque leçon, sans faire défiler tout le parcours. */
const lessonLinks = (courses, theme) =>
  courses.length > 1 &&
  html`<nav class="lesson-links theme-${theme}" aria-label="Aller à une leçon">
    ${courses.map((course) => {
      const number = lessonNumber(course);
      return html`<button data-goto="${course.id}">
        <b>${number === null ? 'Cours' : `Leçon ${number}`}</b><span>${course.title.fr}</span>
      </button>`;
    })}
  </nav>`;

const emptyPath = () =>
  html`<div class="empty">
    ${mascot('happy')}
    <h2 class="section-title">Pas encore de leçon ici</h2>
    <p>Envoie une photo de ce livre à Claude. Il en fait des leçons courtes, comme un jeu.</p>
    <button class="button-primary" data-action="add">Ajouter un cours</button>
  </div>`;

function pathTab(progress) {
  const selected = getSelectedSubject();
  const courses = getCourses().filter((course) => course.subject === selected.id);
  const nextId = nextLessonId(progress, courses);
  const book = getCourses().filter((course) => course.subject === MAIN_SUBJECT);
  return html`<nav class="subjects" aria-label="Matières">
      ${SUBJECTS.map((subject) => subjectButton(subject, subject === selected))}
    </nav>
    ${lessonLinks(courses, selected.theme)} ${dailyCard({ courses: book, progress })}
    ${subjectBook(selected)}
    ${notesSection(
      getNotes().filter((note) => note.subject === selected.id),
      selected.theme,
    )}
    ${
      courses.length
        ? courses.map((course, i) => coursePath(course, i, selected.theme, progress, nextId))
        : emptyPath()
    }`;
}

/* ---------- Mots ---------- */

function reviewMessage(dueCount, seenCount) {
  if (dueCount)
    return `${dueCount} ${dueCount > 1 ? 'mots sont' : 'mot est'} à revoir aujourd’hui.`;
  if (seenCount) return 'Rien d’urgent. Tu peux quand même renforcer tes mots les plus fragiles.';
  return 'Fais une première leçon et tes mots à revoir arriveront ici.';
}

function wordRow(word, level) {
  return html`<div class="word-row">
    <div>${entry(word, 'small')}</div>
    <div class="strength" role="img" aria-label="Niveau ${Math.min(5, level)} sur 5">
      ${STRENGTH_BARS.map((bar) => html`<b class="${level >= bar ? 'is-on' : ''}"></b>`)}
    </div>
  </div>`;
}

function wordsTab(progress) {
  const words = uniqueBy(
    [...getCourses(), ...getNotes()].flatMap((course) => course.words),
    (word) => word.zh,
  );
  const seen = words.filter((word) => progress.words[word.zh]);
  const dueCount = seen.filter((word) => isDue(progress.words[word.zh])).length;
  return html` ${speechBubble(html`<p>${reviewMessage(dueCount, seen.length)}</p>`)}
    <button class="button-primary" data-action="review" ${!seen.length && html`disabled`}>
      ${dueCount ? 'Réviser maintenant' : 'Renforcer mes mots'}
    </button>
    ${words.length > 0 && html`<h2 class="section-title">Tes ${words.length} mots</h2>`}
    ${words.map((word) => wordRow(word, progress.words[word.zh]?.l ?? 0))}`;
}

/* ---------- Profil ---------- */

function weekRow(progress) {
  const mondayOffset = -((new Date().getDay() + 6) % 7);
  return html`<div class="week">
    ${WEEK_DAYS.map((name, i) => {
      const isActive = progress.days[dayKey(mondayOffset + i)];
      return html`<div>${name}<i class="${isActive ? 'is-on' : ''}"></i></div>`;
    })}
  </div>`;
}

function profileTab(progress) {
  const xpToday = progress.days[dayKey()] ?? 0;
  const isReached = xpToday >= DAILY_GOAL;
  const count = streak(progress);
  const lessonsDone = Object.keys(progress.done).filter((id) => /-\d$/.test(id)).length;
  return html` <div class="profile-mascot">${mascot(isReached ? 'happy' : 'idle')}</div>
    <h2 class="section-title">${isReached ? 'Objectif du jour atteint' : 'Objectif du jour'}</h2>
    <div class="progress">
      <i style="width:${Math.min(100, (100 * xpToday) / DAILY_GOAL)}%"></i>
    </div>
    <p>${xpToday} sur ${DAILY_GOAL} XP</p>
    <div class="figures">
      <div><b>${count}</b>${streakUnit(count)}</div>
      <div><b>${progress.xp}</b>XP au total</div>
      <div><b>${lessonsDone}</b>${lessonsDone > 1 ? 'leçons finies' : 'leçon finie'}</div>
    </div>
    <h2 class="section-title">Cette semaine</h2>
    ${weekRow(progress)} ${accountSection()} ${remindersSection()}
    <button class="button-outline is-wide" data-action="effects">
      Effets sonores : ${effectsEnabled() ? 'activés' : 'coupés'}
    </button>
    ${
      voiceName() &&
      html`<button class="button-outline is-wide" data-action="voice">
        Voix chinoise : ${voiceName()} · changer
      </button>`
    }
    <p class="note">Caractères bien écrits de mémoire : ${countAcquired(progress.hz)}</p>
    <p class="note">${SYNC_LABELS[getSyncStatus()]}</p>
    <p class="note">Tracés : Hanzi Writer et Make Me a Hanzi (licence Arphic).</p>`;
}

/* ---------- Ensemble ---------- */

const TAB_CONTENT = { path: pathTab, digest: digestTab, words: wordsTab, profile: profileTab };

export function renderHome(activeTab) {
  const progress = getProgress();
  document.getElementById('streak').textContent = streak(progress);
  document.getElementById('xp').textContent = progress.xp;
  document.getElementById('acquired').textContent = countAcquired(progress.words);
  document.getElementById('home').innerHTML = String(TAB_CONTENT[activeTab](progress));
  document.getElementById('tabs').innerHTML = String(
    html`${TABS.map(
      ({ id, name }) =>
        html`<button data-tab="${id}" ${id === activeTab && html`aria-current="page"`}>
          <svg viewBox="0 0 28 28" aria-hidden="true">${TAB_ICONS[id]}</svg>${name}
        </button>`,
    )}`,
  );
}

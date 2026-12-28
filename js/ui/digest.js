import { countKnown, findLesson } from '../core/digest.js';
import { stop } from '../services/audio.js';
import { findCourse, getDigests } from '../services/store.js';
import { annotatedSentence, entry, listenButton, wordRows } from './components.js';
import { html } from './html.js';
import { bookIcon } from './icons.js';
import { mascot } from './mascot.js';
import { hideOverlay, showScreen } from './overlay.js';

/** L'onglet « Résumé » : le résumé du prof, joué par petites parties, à part du parcours. */

function lessonCard(digest, lesson, progress) {
  const { number, title, words } = lesson;
  const known = countKnown(lesson, progress);
  return html`<div class="digest-lesson ${known > 0 && 'is-started'}">
    <button class="digest-play" data-digest="${digest.id}" data-play="${number}">
      <i>${number}</i>
      <span>
        <b lang="zh">${title.zh}</b><small>${title.py}</small><span>${title.fr}</span>
        <span class="progress"><i style="width:${(100 * known) / words.length}%"></i></span>
        <em>${known} sur ${words.length} mots</em>
      </span>
    </button>
    <button
      class="digest-read"
      data-digest="${digest.id}"
      data-rules="${number}"
      aria-label="Lire la leçon ${number}"
    >
      ${bookIcon}Lire
    </button>
  </div>`;
}

const emptyDigest = () =>
  html`<div class="empty">
    ${mascot('happy')}
    <h2 class="section-title">Pas encore de résumé ici</h2>
    <p>Envoie le résumé de ton prof à Claude. Il en fait un jeu, leçon par leçon.</p>
  </div>`;

export function digestTab(progress) {
  const digests = getDigests();
  if (!digests.length) return emptyDigest();
  return html`<section class="theme-violet">
    <h1 class="digest-title">Résumé du prof</h1>
    <p class="digest-hint">Touche une leçon pour jouer</p>
    ${digests.map((digest) => digest.lessons.map((lesson) => lessonCard(digest, lesson, progress)))}
  </section>`;
}

/** Fin d'une partie. @param {import('../core/session.js').Session} session */
export function roundSummary({ round, xp, score }, progress) {
  const lesson = findLesson(findCourse(round.digestId), round.number);
  return html`<div class="celebration">
    ${mascot('happy')}
    <h2>Partie gagnée !</h2>
    <p>Leçon ${lesson.number} · <span lang="zh">${lesson.title.zh}</span></p>
    <p class="pinyin">${lesson.title.py}</p>
    <p>${lesson.title.fr}</p>
    <div class="figures">
      <div><b>+${xp}</b>XP</div>
      <div><b>${score.right}/${score.total}</b>justes</div>
      <div><b>${countKnown(lesson, progress)}</b>mots sur ${lesson.words.length}</div>
    </div>
  </div>`;
}

const rule = ({ pattern, py, fr, examples }) =>
  html`<div class="panel">
    ${entry({ zh: pattern, py, fr }, 'small')}
    ${examples.map(
      (example) =>
        html`<div class="panel-example">
          ${annotatedSentence(example)}
          <p>${example.fr}</p>
          ${listenButton(example.zh)}
        </div>`,
    )}
  </div>`;

/** Tous les mots et toutes les règles d'une leçon du résumé. */
export function openDigestReader({ number, title, words, grammar }, { onClose, onPlay }) {
  showScreen({
    content: html`<p class="digest-hint">Leçon ${number} · résumé</p>
      ${entry(title, 'medium')}
      <h2 class="section-title">${words.length} mots</h2>
      ${wordRows(words)}
      ${
        grammar.length > 0 &&
        html`<h2 class="section-title">La grammaire</h2>
          ${grammar.map(rule)}`
      }`,
    action: 'Jouer',
    theme: 'violet',
    onPrimary: () => {
      stop();
      onPlay();
    },
    onClose: () => {
      stop();
      hideOverlay();
      onClose();
    },
  });
}

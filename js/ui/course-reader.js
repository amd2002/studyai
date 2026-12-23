import { findCourse, isOwnCourse, removeCourse } from '../services/store.js';
import { annotatedSentence, entry, listenButton } from './components.js';
import { html } from './html.js';
import { hideOverlay, showScreen } from './overlay.js';

const wordGloss = (sentence, words) => {
  const used = words.filter((word) => sentence.zh.includes(word.zh));
  if (!used.length) return null;
  return html`<ul class="gloss">
    ${used.map((word) => html`<li><span lang="zh">${word.zh}</span> (${word.py}) : ${word.fr}</li>`)}
  </ul>`;
};

/** Relire un cours : ses mots, sa grammaire et son texte annoté. */
export function openCourseReader(courseId, { onClose }) {
  const course = findCourse(courseId);
  const close = () => {
    hideOverlay();
    onClose();
  };

  const root = showScreen({
    content: html` ${entry(course.title, 'medium')}
      <h2 class="section-title">Les mots</h2>
      <div class="word-grid">
        ${course.words.map((word) => html`<div class="panel">${entry(word, 'small')}</div>`)}
      </div>
      ${
        course.grammar.length > 0 &&
        html`<h2 class="section-title">La grammaire</h2>
          ${course.grammar.map(
            (point) =>
              html`<div class="panel">${entry({ ...point, zh: point.pattern }, 'small')}</div>`,
          )}`
      }
      <h2 class="section-title">Le texte</h2>
      ${course.sentences.map(
        (sentence) =>
          html`<div class="panel">
            ${annotatedSentence(sentence)}
            <p>${sentence.fr}</p>
            ${wordGloss(sentence, course.words)} ${listenButton(sentence.zh)}
          </div>`,
      )}
      ${
        isOwnCourse(courseId) &&
        html`<button class="button-link" data-action="delete">Supprimer ce cours</button>`
      }`,
    onClose: close,
  });

  const deleteButton = root.querySelector('[data-action="delete"]');
  let isConfirmed = false;
  deleteButton?.addEventListener('click', () => {
    if (!isConfirmed) {
      isConfirmed = true;
      deleteButton.textContent = 'Appuie encore pour supprimer';
      return;
    }
    removeCourse(courseId);
    close();
  });
}

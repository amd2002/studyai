import { canListen, speak, stop } from '../services/audio.js';
import { findCourse, removeCourse } from '../services/store.js';
import { annotatedSentence, entry, listenButton } from './components.js';
import { html } from './html.js';
import { hideOverlay, showScreen } from './overlay.js';
import { mountReadingOptions, readingOptions } from './reading-options.js';

const wordGloss = (sentence, words) => {
  const used = words.filter((word) => sentence.zh.includes(word.zh));
  if (!used.length) return null;
  return html`<ul class="gloss">
    ${used.map((word) => html`<li><span lang="zh">${word.zh}</span> (${word.py}) : ${word.fr}</li>`)}
  </ul>`;
};

const textSection = ({ sentences, words }) =>
  html`<h2 class="section-title">Le texte</h2>
    <div class="reading-bar">
      ${canListen() && html`<button class="listen" data-action="read-all">Tout écouter</button>`}
      ${readingOptions(['pinyin', 'translation', ...(canListen() ? ['slow'] : [])])}
    </div>
    <p class="note reading-hint">Touche une phrase pour voir ce qui est caché.</p>
    <div class="reading">
      ${sentences.map(
        (sentence) =>
          html`<div class="panel reading-sentence">
            ${annotatedSentence(sentence)}
            <div class="reading-translation">
              <p>${sentence.fr}</p>
              ${wordGloss(sentence, words)}
            </div>
            ${listenButton(sentence.zh)}
          </div>`,
      )}
    </div>`;

const wordsSection = ({ words }) =>
  html`<h2 class="section-title">Les mots</h2>
    <div class="word-grid">
      ${words.map((word) => html`<div class="panel">${entry(word, 'small')}</div>`)}
    </div>`;

const grammarSection = ({ grammar }) =>
  grammar.length > 0 &&
  html`<h2 class="section-title">La grammaire</h2>
    ${grammar.map(
      (point) => html`<div class="panel">${entry({ ...point, zh: point.pattern }, 'small')}</div>`,
    )}`;

/** Lit tout le texte, phrase par phrase, en montrant où on en est. */
function mountReadAll(root, sentences, getOptions) {
  const button = root.querySelector('[data-action="read-all"]');
  if (!button) return;
  const panels = [...root.querySelectorAll('.reading-sentence')];
  let isReading = false;

  async function readAll() {
    isReading = true;
    button.textContent = 'Arrêter';
    for (const [i, panel] of panels.entries()) {
      panel.classList.add('is-read');
      panel.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const isFinished = await speak(sentences[i].zh, { slow: getOptions().slow });
      panel.classList.remove('is-read');
      if (!isFinished || !root.isConnected) break;
    }
    isReading = false;
    button.textContent = 'Tout écouter';
  }

  button.addEventListener('click', () => (isReading ? stop() : readAll()));
}

function mountText(root, sentences) {
  const reading = root.querySelector('.reading');
  const hint = root.querySelector('.reading-hint');

  const getOptions = mountReadingOptions(root, ({ pinyin, translation }) => {
    reading.classList.toggle('hides-pinyin', !pinyin);
    reading.classList.toggle('hides-translation', !translation);
    hint.hidden = pinyin && translation;
    reading.querySelectorAll('.is-revealed').forEach((el) => el.classList.remove('is-revealed'));
  });

  reading.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    event.target.closest('.reading-sentence')?.classList.toggle('is-revealed');
  });
  mountReadAll(root, sentences, getOptions);
}

function mountDelete(root, onConfirmed) {
  const button = root.querySelector('[data-action="delete"]');
  let isConfirmed = false;
  button.addEventListener('click', () => {
    if (isConfirmed) return onConfirmed();
    isConfirmed = true;
    button.textContent = 'Appuie encore pour supprimer';
  });
}

/** Lire un cours : son texte annoté, ses mots et sa grammaire. */
export function openCourseReader(courseId, { onClose }) {
  const course = findCourse(courseId);
  const close = () => {
    stop();
    hideOverlay();
    onClose();
  };
  const root = showScreen({
    content: html`${entry(course.title, 'medium')} ${textSection(course)} ${wordsSection(course)}
      ${grammarSection(course)}
      <button class="button-link" data-action="delete">Supprimer ce cours</button>`,
    onClose: close,
  });
  mountText(root, course.sentences);
  mountDelete(root, () => {
    removeCourse(courseId);
    close();
  });
}

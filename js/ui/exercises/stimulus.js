import { annotatedSentence, entry, glossList, listenButton, speechBubble } from '../components.js';
import { html } from '../html.js';
import { speakerIcon } from '../icons.js';

/** Ce que dit la mascotte : un mot, une phrase, une traduction ou un son. */

/** Écouter est toute la question : un seul grand bouton. */
const listenStage = ({ zh }) =>
  html`<div class="listen-stage">
    <button class="listen-round" data-speak="${zh}" aria-label="Réécouter">${speakerIcon}</button>
  </div>`;

/** Le pinyin reste à portée de main, mais il faut le demander. */
const hiddenPinyin = (sentence) =>
  html`<div class="without-pinyin">${annotatedSentence(sentence)}</div>
    <button class="button-link" data-action="show-pinyin">Voir le pinyin</button>`;

/** Les mots nouveaux d'un exercice du livre : montrés, jamais devinés. */
export const helpWords = (help = []) =>
  help.length > 0 &&
  html`<div class="help-words">
    <b>Mots utiles</b>
    ${glossList(help)}
  </div>`;

const bookLines = (lines) =>
  html`<div class="book-lines">
    ${lines.map((line) => html`<div>${entry(line, 'small')}</div>`)}
  </div>`;

/** Au milieu de l'écran, sans la mascotte : un mot dont on cherche le pinyin, ou une phrase à trou. */
const centeredStage = ({ zh, sentence, gap, fr }) =>
  html`<div class="centered-stage">
    ${zh && html`<p class="zh zh-huge" lang="zh">${zh}</p>`}
    ${sentence && annotatedSentence(sentence, gap)}
    <p>${fr}</p>
  </div>`;

export const renderStimulus = (stimulus) =>
  stimulus.centered ? centeredStage(stimulus.centered) : spokenStimulus(stimulus);

function spokenStimulus({ word, sentence, gap, fr, listen, pinyin, hidesPinyin, lines }) {
  if (listen) return listenStage(listen);
  if (lines) return bookLines(lines);
  if (!word && !sentence && !fr && !pinyin) return null;
  return speechBubble(
    html` ${pinyin && html`<p class="zh zh-medium">${pinyin}</p>`}
    ${
      word &&
      html`<p class="zh zh-large" lang="zh">${word.zh}</p>
        <p class="pinyin">${word.py}</p>
        ${listenButton(word.zh)}`
    }
    ${sentence && (hidesPinyin ? hiddenPinyin(sentence) : annotatedSentence(sentence, gap))}
    ${fr && html`<p>${fr}</p>`}`,
  );
}

export function mountStimulus(root) {
  root.querySelector('[data-action="show-pinyin"]')?.addEventListener('click', ({ target }) => {
    root.querySelector('.without-pinyin').classList.remove('without-pinyin');
    target.remove();
  });
  root.querySelector('.listen-round')?.click();
}

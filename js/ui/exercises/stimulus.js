import { canListen, mute } from '../../services/audio.js';
import { annotatedSentence, listenButton, speechBubble } from '../components.js';
import { html } from '../html.js';
import { speakerIcon } from '../icons.js';

/** Ce que dit la mascotte : un mot, une phrase, une traduction ou un son. */

/** Écouter est toute la question : un seul grand bouton. */
const listenStage = ({ zh }) =>
  html`<div class="listen-stage">
    <button class="listen-round" data-speak="${zh}" aria-label="Réécouter">${speakerIcon}</button>
  </div>`;

const readInstead = ({ py }) =>
  html`<p class="pinyin">Son coupé : lis le pinyin</p>
    <p class="zh zh-small">${py}</p>`;

/** En bas de l'écran, loin des boutons d'écoute. */
export const muteLink = ({ listen }) =>
  listen &&
  canListen() &&
  html`<button class="button-link mute-link" data-action="mute">Je ne peux pas écouter</button>`;

/** Le pinyin reste à portée de main, mais il faut le demander. */
const hiddenPinyin = (sentence) =>
  html`<div class="without-pinyin">${annotatedSentence(sentence)}</div>
    <button class="button-link" data-action="show-pinyin">Voir le pinyin</button>`;

export function renderStimulus({ word, sentence, gap, fr, listen, hidesPinyin }) {
  if (listen && canListen()) return listenStage(listen);
  if (!word && !sentence && !fr && !listen) return null;
  return speechBubble(
    html` ${listen && readInstead(listen)}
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

export function mountStimulus(root, { listen }, { redraw }) {
  root.querySelector('[data-action="show-pinyin"]')?.addEventListener('click', ({ target }) => {
    root.querySelector('.without-pinyin').classList.remove('without-pinyin');
    target.remove();
  });
  if (!listen) return;
  root.querySelector('[data-action="mute"]')?.addEventListener('click', () => {
    mute();
    redraw();
  });
  root.querySelector('.listen-round')?.click();
}

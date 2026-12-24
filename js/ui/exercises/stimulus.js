import { canListen, mute, speak } from '../../services/audio.js';
import { annotatedSentence, listenButton, speechBubble } from '../components.js';
import { html } from '../html.js';

/** Ce que dit la mascotte : un mot, une phrase, une traduction ou un son. */

const listening = (item) =>
  canListen()
    ? html`<div class="listen-row">
          ${listenButton(item.zh)}
          <button class="button-outline" data-speak-slowly="${item.zh}">Lentement</button>
        </div>
        <button class="button-link" data-action="mute">Je ne peux pas écouter</button>`
    : html`<p class="pinyin">Son coupé : lis le pinyin</p>
        <p class="zh zh-small">${item.py}</p>`;

/** Le pinyin reste à portée de main, mais il faut le demander. */
const hiddenPinyin = (sentence) =>
  html`<div class="without-pinyin">${annotatedSentence(sentence)}</div>
    <button class="button-link" data-action="show-pinyin">Voir le pinyin</button>`;

export function renderStimulus({ word, sentence, gap, fr, listen, hidesPinyin }) {
  if (!word && !sentence && !fr && !listen) return null;
  return speechBubble(
    html` ${listen && listening(listen)}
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
  speak(listen.zh);
}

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

export function renderStimulus({ word, sentence, gap, fr, listen }) {
  if (!word && !sentence && !fr && !listen) return null;
  return speechBubble(
    html` ${listen && listening(listen)}
    ${
      word &&
      html`<p class="zh zh-large" lang="zh">${word.zh}</p>
        <p class="pinyin">${word.py}</p>
        ${listenButton(word.zh)}`
    }
    ${sentence && annotatedSentence(sentence, gap)} ${fr && html`<p>${fr}</p>`}`,
  );
}

export function mountStimulus(root, { listen }, { redraw }) {
  if (!listen) return;
  root.querySelector('[data-action="mute"]')?.addEventListener('click', () => {
    mute();
    redraw();
  });
  speak(listen.zh);
}

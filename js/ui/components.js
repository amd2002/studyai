import { findTokens, tokenize } from '../core/tokenizer.js';
import { canListen } from '../services/audio.js';
import { html } from './html.js';
import { speakerIcon } from './icons.js';
import { mascot } from './mascot.js';

/** Morceaux d'interface partagés par plusieurs écrans. */

/** Chinois en grand, puis pinyin, puis français. */
export const entry = ({ zh, py, fr }, size = 'large') =>
  html` <p class="zh zh-${size}" lang="zh">${zh}</p>
    <p class="pinyin">${py}</p>
    <p>${fr}</p>`;

/** Phrase avec le pinyin sous chaque mot ; `gap` cache un mot. */
export function annotatedSentence(sentence, gap = null) {
  const tokens = tokenize(sentence);
  const hidden = gap ? findTokens(tokens, gap) : new Set();
  const parts = tokens.map((token, i) => {
    if (!hidden.has(i)) return html`<span>${token.zh}<small>${token.py || ' '}</small></span>`;
    return hidden.has(i - 1) ? null : html`<span class="gap"> <small> </small></span>`;
  });
  return html`<div class="sentence" lang="zh">${parts}</div>`;
}

/** Les autres exemples du livre, repliés pour ne pas noyer la règle. */
export const moreExamples = ({ examples = [] }) =>
  examples.length > 0 &&
  html`<details class="more-examples">
    <summary>Voir les ${examples.length} exemples du livre</summary>
    ${examples.map((example) => html`<div>${entry(example, 'small')} ${listenButton(example.zh)}</div>`)}
  </details>`;

/** Mot à mot : un mot par ligne. */
export const glossList = (entries) =>
  entries.length > 0 &&
  html`<ul class="gloss">
    ${entries.map(
      ({ zh, py, fr }) =>
        html`<li><b lang="zh">${zh}</b><span class="pinyin">${py}</span><span>${fr}</span></li>`,
    )}
  </ul>`;

export const listenButton = (text) =>
  canListen() && html`<button class="listen" data-speak="${text}">${speakerIcon}Écouter</button>`;

export const speechBubble = (content, mood = 'idle') =>
  html`<div class="speech">
    ${mascot(mood)}
    <div class="bubble">${content}</div>
  </div>`;

const CONFETTI_COLORS = ['#d93a1c', '#ffc43d', '#0a7d78', '#2468c9'];

export const confetti = () =>
  html`<div class="confetti" aria-hidden="true">
    ${Array.from({ length: 28 }, (_, i) => {
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const delay = ((i % 7) * 0.12).toFixed(2);
      return html`<i
        style="left:${(i * 37) % 100}%;background:${color};animation-delay:${delay}s"
      ></i>`;
    })}
  </div>`;

/** Un mot par ligne, chinois en grand à gauche. Toucher une ligne fait entendre le mot. */
export const wordRows = (words) =>
  html`<div class="word-rows">
    ${words.map(
      ({ zh, py, fr }) =>
        html`<button data-speak="${zh}">
          <b lang="zh">${zh}</b><span><small>${py}</small>${fr}</span>
        </button>`,
    )}
  </div>`;

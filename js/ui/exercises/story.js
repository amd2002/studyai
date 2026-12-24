import { loadStrokes } from '../../services/strokes.js';
import { speak } from '../../services/audio.js';
import { listenButton } from '../components.js';
import { html } from '../html.js';

/** Le caractère dessiné trait par trait, chaque morceau dans sa couleur. */
const drawing = ({ strokes }, parts) =>
  html`<svg viewBox="0 0 1024 1024" aria-hidden="true">
    <g transform="scale(1, -1) translate(0, -900)">
      ${strokes.map((path, i) => {
        const part = parts.findIndex((candidate) => candidate.strokes.includes(i));
        return html`<path d="${path}" class="part-${part}" />`;
      })}
    </g>
  </svg>`;

/** De quoi un caractère est fait, et une histoire pour le retenir. */
export const story = {
  action: 'J’ai compris',

  render: ({ hanzi: { char, py, fr, parts, story: text, isTrick } }) =>
    html`<div class="hanzi-head">
        <div class="hanzi-drawing zh" lang="zh">${char}</div>
        <div>
          <p class="hanzi-pinyin">${py}</p>
          <p class="write-meaning">${fr}</p>
          ${listenButton(char)}
        </div>
      </div>
      <div class="hanzi-parts">
        ${parts.map(
          (part, i) =>
            html`<div class="hanzi-part">
              <b class="part-${i}" lang="zh">${part.zh}</b><small>${part.py}</small>
              <span>${part.fr}</span>
            </div>`,
        )}
      </div>
      <p class="hanzi-story">
        <b>${isTrick ? 'Une astuce pour le retenir' : 'D’où il vient'}</b> ${text}
      </p>`,

  mount(root, { hanzi }, controls) {
    speak(hanzi.char);
    controls.ready(null);
    // Sans le tracé, le caractère reste affiché en texte.
    loadStrokes(hanzi.char).then(
      (strokes) => {
        root.querySelector('.hanzi-drawing').innerHTML = String(drawing(strokes, hanzi.parts));
      },
      () => {},
    );
  },
};

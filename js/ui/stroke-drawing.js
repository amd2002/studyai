import { html } from './html.js';

/** Dessine des traits. `classOf(i)` donne la classe du trait numéro i, qui fixe sa couleur. */
export const strokeDrawing = (strokes, classOf) =>
  html`<svg viewBox="0 0 1024 1024" aria-hidden="true">
    <g transform="scale(1, -1) translate(0, -900)">
      ${strokes.map((path, i) => html`<path d="${path}" class="${classOf(i)}" />`)}
    </g>
  </svg>`;

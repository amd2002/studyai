import { html } from './html.js';

/** La chèvre de Guangzhou (羊城, la « ville des chèvres »). */
const EYES = {
  open: html`<g class="mascot-eyes">
    <ellipse cx="47" cy="43" rx="5" ry="6.5" fill="#33201a" />
    <ellipse cx="73" cy="43" rx="5" ry="6.5" fill="#33201a" />
    <circle cx="49" cy="40.5" r="2" fill="#fff" />
    <circle cx="75" cy="40.5" r="2" fill="#fff" />
  </g>`,
  happy: html`<path
    d="M42 45q5-8 10 0M68 45q5-8 10 0"
    fill="none"
    stroke="#33201a"
    stroke-width="4"
    stroke-linecap="round"
  />`,
};

const FACES = {
  idle: html`${EYES.open}<path
      d="M53 65q7 6 14 0"
      fill="none"
      stroke="#33201a"
      stroke-width="3"
      stroke-linecap="round"
    />`,
  happy: html`${EYES.happy}<path d="M51 63h18q-2 10-9 10t-9-10" fill="#7d1a06" />`,
  sad: html`${EYES.open}<path
      d="M39 34l11-4M81 34l-11-4"
      stroke="#7d5239"
      stroke-width="3.5"
      stroke-linecap="round"
    /><path
      d="M54 69q6-5 12 0"
      fill="none"
      stroke="#33201a"
      stroke-width="3"
      stroke-linecap="round"
    />`,
};

/** @param {'idle' | 'happy' | 'sad'} mood */
export const mascot = (mood = 'idle') =>
  html`<svg class="mascot mascot-${mood}" viewBox="0 0 120 132" aria-hidden="true">
    <ellipse cx="60" cy="127" rx="34" ry="5" fill="#00000022" />
    <path d="M42 104v20h11v-18M67 106v18h11v-20" fill="#6b4433" />
    <path d="M28 92c-8-18 10-32 32-32s40 14 32 32c4 14-10 22-32 22S24 106 28 92" fill="#ffe7c7" />
    <path d="M78 63c12 5 18 16 14 29 4 14-10 22-32 22 26-6 30-28 18-51" fill="#eecb9f" />
    <g class="mascot-head">
      <path d="M41 33C24 30 16 16 24 5c4 10 14 12 24 16z" fill="#9a6a4b" />
      <path d="M79 33C96 30 104 16 96 5c-4 10-14 12-24 16z" fill="#7d5239" />
      <path class="mascot-ear-left" d="M31 40C17 36 9 42 8 51c9 5 19 3 25-3z" fill="#eecb9f" />
      <path class="mascot-ear-right" d="M89 40c14-4 22 2 23 11-9 5-19 3-25-3z" fill="#eecb9f" />
      <path d="M33 42c0-18 12-26 27-26s27 8 27 26c0 20-10 36-27 36S33 62 33 42" fill="#ffe7c7" />
      <path d="M75 20c8 5 12 12 12 22 0 20-10 36-27 36 18-10 24-34 15-58" fill="#f3d5ac" />
      <path d="M44 24c-4-8 4-14 10-10 3-7 13-6 14 1 7-2 12 6 7 11-9 5-22 5-31-2" fill="#fff8ec" />
      <ellipse cx="60" cy="61" rx="15" ry="12" fill="#fff3e0" />
      <path
        d="M55 55h10l-5 5z"
        fill="#c0603f"
        stroke="#c0603f"
        stroke-width="2"
        stroke-linejoin="round"
      />
      ${FACES[mood]}
    </g>
    <path d="M34 74q26 15 52 0l4 11q-30 16-60 0z" fill="#d93a1c" />
    <path d="M72 88l14-4 5 26-13 3z" fill="#d93a1c" />
    <path d="M90 85q-30 16-60 0l1-4q29 14 58 0zM91 110l-13 3-1-4 13-3z" fill="#a52409" />
  </svg>`;

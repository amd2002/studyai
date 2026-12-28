import { html } from './html.js';

export const TAB_ICONS = {
  path: html`<path d="M14 3l11 9v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V12z" fill="#f0622b" /><path
      d="M11 25v-8h6v8"
      fill="#7d1a06"
    />`,
  digest: html`<rect x="5" y="3" width="18" height="22" rx="4" fill="#7a4fc4" /><path
      d="M15.5 6.5L9.5 15h4l-1 6.5 6-8.5h-4z"
      fill="#fff"
    />`,
  words: html`<rect x="6" y="3" width="18" height="20" rx="4" fill="#0a7d78" /><rect
      x="3"
      y="6"
      width="18"
      height="20"
      rx="4"
      fill="#33b3a6"
    /><path d="M8 13h8M8 18h5" stroke="#fff" stroke-width="2.5" stroke-linecap="round" />`,
  add: html`<rect x="3" y="7" width="22" height="18" rx="5" fill="#2468c9" /><path
      d="M9 7l2-4h6l2 4"
      fill="#174a94"
    /><path d="M14 12v8M10 16h8" stroke="#fff" stroke-width="2.8" stroke-linecap="round" />`,
  profile: html`<circle cx="14" cy="9" r="6" fill="#ffc43d" /><path
      d="M3 25q1-9 11-9t11 9z"
      fill="#d99a00"
    />`,
};

export const bookIcon = html`<svg
  viewBox="0 0 28 28"
  fill="none"
  stroke="#fff"
  stroke-width="2.5"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M14 7q-5-4-11-3v18q6-1 11 3 5-4 11-3V4q-6-1-11 3v18" />
</svg>`;

export const speakerIcon = html`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
  <path d="M2 7h4l5-4v14l-5-4H2z" fill="currentColor" />
  <path
    d="M14 6q3 4 0 8"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
  />
</svg>`;

const CHEST_LID = {
  open: html`<path d="M10 30L16 6h52l6 24z" fill="#a52409" /><path
      d="M17 30l4-18h42l4 18z"
      fill="#6f1705"
    /><ellipse cx="42" cy="32" rx="28" ry="10" fill="#ffc43d" /><circle
      cx="30"
      cy="27"
      r="6"
      fill="#ffe08a"
    /><circle cx="46" cy="24" r="7" fill="#ffd45f" />`,
  closed: html`<path d="M8 34V24Q8 8 24 8h36q16 0 16 16v10z" fill="#e8583a" /><path
      d="M60 8q16 0 16 16v10H64V24q0-12-4-16"
      fill="#c23a1c"
    />`,
};

export const chestIcon = (isOpen) =>
  html`<svg class="chest-icon" viewBox="0 0 84 72" aria-hidden="true">
    ${isOpen ? CHEST_LID.open : CHEST_LID.closed}
    <path d="M8 34h68v28q0 6-6 6H14q-6 0-6-6z" fill="#d93a1c" />
    <path d="M64 34h12v28q0 6-6 6h-8q2-2 2-6z" fill="#a52409" />
    <path d="M8 34h68v7H8zM20 34h7v34h-7zM57 34h7v34h-7z" fill="#ffc43d" />
    <rect
      x="35"
      y="33"
      width="14"
      height="17"
      rx="4"
      fill="#fff0c2"
      stroke="#d99a00"
      stroke-width="2"
    />
    <circle cx="42" cy="41" r="2.5" fill="#7d4a00" />
  </svg>`;

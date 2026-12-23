import { readJson, write } from '../services/local-storage.js';
import { html } from './html.js';

/** Réglages de lecture, gardés d'un cours à l'autre. */
const KEY = 'studyai-zh-reading';
const DEFAULTS = { pinyin: true, translation: true, slow: false };
const LABELS = { pinyin: 'Pinyin', translation: 'Traduction', slow: 'Lent' };

const load = () => ({ ...DEFAULTS, ...readJson(KEY) });

/** @param {(keyof typeof DEFAULTS)[]} names  les réglages à proposer */
export const readingOptions = (names) => {
  const options = load();
  return html`${names.map(
    (name) =>
      html`<button
        class="toggle"
        data-option-name="${name}"
        aria-pressed="${String(options[name])}"
      >
        ${LABELS[name]}
      </button>`,
  )}`;
};

/** @returns {() => typeof DEFAULTS} les réglages actuels */
export function mountReadingOptions(root, onChange) {
  let options = load();
  root.querySelectorAll('[data-option-name]').forEach((button) =>
    button.addEventListener('click', () => {
      const name = button.dataset.optionName;
      options = { ...options, [name]: !options[name] };
      button.setAttribute('aria-pressed', options[name]);
      write(KEY, JSON.stringify(options));
      onChange(options);
    }),
  );
  onChange(options);
  return () => options;
}

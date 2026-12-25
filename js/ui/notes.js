import { findSubject } from '../core/subjects.js';
import { html } from './html.js';

/** Notes de classe : la photo d'un tableau devient une fiche courte, rangée dans sa matière. */
const DATE = new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long' });

/** Midi évite de changer de jour selon le fuseau. */
const dateLabel = (date) => date && DATE.format(new Date(`${date}T12:00`));

export const notesSection = (notes, theme) =>
  notes.length > 0 &&
  html`<section class="class-notes theme-${theme}">
    <h2 class="section-title">Notes de classe</h2>
    ${notes.map(
      ({ id, title, date, words }) =>
        html`<button class="card-button class-note" data-note="${id}">
          <span class="zh zh-small" lang="zh">${title.zh}</span>
          <small>${title.py}</small>
          <b>${title.fr}</b>
          <small>${date && `${dateLabel(date)} · `}${words.length} mots</small>
        </button>`,
    )}
  </section>`;

/** En haut d'une note : la matière et le jour, pour savoir d'où elle vient. */
export function noteHeading({ subject, date }) {
  const { theme, name } = findSubject(subject);
  return html`<p class="note-heading theme-${theme}">
    <b lang="zh">${name.zh}</b> ${name.py} · ${name.fr}${date && ` · ${dateLabel(date)}`}
  </p>`;
}

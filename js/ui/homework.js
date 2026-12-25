import { loadStrokes } from '../services/strokes.js';
import { html } from './html.js';
import { strokeDrawing } from './stroke-drawing.js';

/** La synthèse de fin de leçon : quoi écrire sur le cahier, et combien de fois. */

const homeworkRow = ({ word, times }) =>
  html`<details class="homework-word" data-strokes="${word.zh}">
    <summary>
      <span><b lang="zh">${word.zh}</b><small class="pinyin">${word.py}</small> ${word.fr}</span>
      <strong>${times} fois</strong>
    </summary>
    <div class="homework-strokes"></div>
  </details>`;

export const homeworkSection = (homework) =>
  homework.length > 0 &&
  html`<section class="homework">
    <h3>Sur ton cahier</h3>
    <p>Écris ces mots. Touche un mot pour voir l’ordre des traits.</p>
    ${homework.map(homeworkRow)}
  </section>`;

/** Une case par trait : ce qui est déjà écrit en noir, le trait à ajouter en rouge. */
const strokeSteps = ({ strokes }) =>
  html`<ol>
    ${strokes.map(
      (_, last) =>
        html`<li>
          ${strokeDrawing(strokes.slice(0, last + 1), (i) => (i === last ? 'is-new' : ''))}
        </li>`,
    )}
  </ol>`;

async function showStrokes(row) {
  const box = row.querySelector('.homework-strokes');
  if (!row.open || box.childElementCount) return;
  try {
    const characters = await Promise.all([...row.dataset.strokes].map(loadStrokes));
    box.innerHTML = characters.map((strokes) => String(strokeSteps(strokes))).join('');
  } catch {
    box.textContent = 'L’ordre des traits n’a pas pu être chargé.';
  }
}

export function mountHomework(root) {
  for (const row of root.querySelectorAll('.homework-word'))
    row.addEventListener('toggle', () => showStrokes(row));
}

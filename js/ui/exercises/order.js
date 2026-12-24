import { misplacedWords } from '../../core/compare.js';
import { syllablesOf } from '../../core/tokenizer.js';
import { speak } from '../../services/audio.js';
import { glossList } from '../components.js';
import { html } from '../html.js';
import { helpWords, mountStimulus, renderStimulus } from './stimulus.js';

/** Le pinyin au-dessus de chaque caractère, ou du mot entier si le compte n'y est pas. */
function chipLabel(chip) {
  const syllables = syllablesOf(chip);
  const parts = syllables ? [...chip.zh].map((zh, i) => ({ zh, py: syllables[i] })) : [chip];
  return parts.map(({ zh, py }) => html`<span><small>${py}</small>${zh}</span>`);
}

/** Le sens des mots, dans le désordre : une aide, pas la réponse. Elle se demande. */
const hint = (words = []) =>
  words.length > 0 &&
  html`<details class="hint">
    <summary>Un indice</summary>
    ${glossList(words)}
  </details>`;

export const order = {
  action: 'Vérifier',

  render: ({ stimulus, chips, hints }) =>
    html`<div class="order-exercise">
      ${renderStimulus(stimulus)} ${stimulus.help ? helpWords(stimulus.help) : hint(hints)}
      <div class="answer-line" aria-label="Ta réponse"></div>
      <div class="chips">
        ${chips.map(
          (chip, i) =>
            html`<button class="card-button chip" data-chip="${i}" lang="zh">
              ${chipLabel(chip)}
            </button>`,
        )}
      </div>
    </div>`,

  mount(root, exercise, controls) {
    const line = root.querySelector('.answer-line');
    const chips = [...root.querySelectorAll('[data-chip]')];
    let picked = [];

    /** Montre, dans la réponse de l'élève, les mots en trop ou mal placés. */
    const markMistakes = (given) => {
      const misplaced = misplacedWords(given, exercise.blocks);
      [...line.children].forEach((chip, i) =>
        chip.classList.add(misplaced.has(i) ? 'is-wrong' : 'is-correct'),
      );
    };

    const check = () => {
      root.querySelectorAll('.chip').forEach((chip) => (chip.disabled = true));
      const given = picked.map((i) => exercise.chips[i].zh);
      const isCorrect = [exercise.answer, ...exercise.alsoCorrect].includes(given.join(''));
      if (!isCorrect) markMistakes(given);
      return isCorrect;
    };

    const update = () => {
      line.innerHTML = picked
        .map(
          (i) =>
            html`<button class="card-button chip" data-picked="${i}" lang="zh">
              ${chipLabel(exercise.chips[i])}
            </button>`,
        )
        .join('');
      chips.forEach((chip, i) => chip.classList.toggle('is-used', picked.includes(i)));
      if (picked.length) controls.ready(check);
      else controls.notReady();
    };

    chips.forEach((chip, i) =>
      chip.addEventListener('click', () => {
        picked.push(i);
        if (!exercise.stimulus.listen) speak(exercise.chips[i].zh);
        update();
      }),
    );
    line.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-picked]');
      if (!chip) return;
      picked = picked.filter((i) => i !== Number(chip.dataset.picked));
      update();
    });
    mountStimulus(root);
  },
};

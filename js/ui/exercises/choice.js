import { speak } from '../../services/audio.js';
import { html } from '../html.js';
import { helpWords, mountStimulus, renderStimulus } from './stimulus.js';

const wordLabel = ({ zh, py }) =>
  html`<span class="zh zh-small" lang="zh">${zh}</span><small>${py}</small>`;

/** Ce que montre chaque choix. « characters » : le pinyin et le sens arrivent après la réponse. */
const LABELS = {
  fr: ({ fr }) => fr,
  zh: wordLabel,
  gap: wordLabel,
  book: ({ zh, py, fr }) =>
    html`<span class="zh zh-small" lang="zh">${zh}</span><small>${py}${fr && ` · ${fr}`}</small>`,
  pinyin: ({ py }) => py,
  characters: ({ zh, py, fr }) =>
    html`<span class="zh zh-medium" lang="zh">${zh}</span>
      <small class="option-details">${py}<br />${fr}</small>`,
};

export const choice = {
  action: 'Vérifier',

  render: ({ stimulus, options, optionsIn }) =>
    html` ${renderStimulus(stimulus)}
      <div class="options is-${optionsIn}">
        ${options.map(
          (option, i) =>
            html`<button class="card-button" data-option="${i}">
              ${LABELS[optionsIn](option)}
            </button>`,
        )}
      </div>
      ${helpWords(stimulus.help)}`,

  mount(root, exercise, controls) {
    const buttons = [...root.querySelectorAll('[data-option]')];
    const answerIndex = exercise.options.findIndex((option) => option.zh === exercise.answer);

    const check = (chosen) => {
      buttons.forEach((button) => (button.disabled = true));
      root.querySelector('.options').classList.add('is-checked');
      buttons[chosen].classList.add('is-wrong');
      buttons[answerIndex].classList.remove('is-wrong');
      buttons[answerIndex].classList.add('is-correct');
      return chosen === answerIndex;
    };

    buttons.forEach((button, i) =>
      button.addEventListener('click', () => {
        if (exercise.checksOnTap) return controls.resolve(check(i));
        buttons.forEach((other) => other.classList.toggle('is-selected', other === button));
        // Dans un texte à trou, entendre le mot ne donne pas la réponse, mais gêne la lecture.
        if (exercise.optionsIn === 'zh' && !exercise.stimulus.gap) speak(exercise.options[i].zh);
        return controls.ready(() => check(i));
      }),
    );
    mountStimulus(root);
  },
};

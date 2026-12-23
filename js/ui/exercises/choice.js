import { speak } from '../../services/audio.js';
import { html } from '../html.js';
import { mountStimulus, renderStimulus } from './stimulus.js';

const optionLabel = (option, language) =>
  language === 'fr'
    ? option.fr
    : html`<span class="zh zh-small" lang="zh">${option.zh}</span><small>${option.py}</small>`;

export const choice = {
  action: 'Vérifier',

  render: ({ stimulus, options, optionsIn }) =>
    html` ${renderStimulus(stimulus)}
      <div class="options">
        ${options.map(
          (option, i) =>
            html`<button class="card-button" data-option="${i}">
              ${optionLabel(option, optionsIn)}
            </button>`,
        )}
      </div>`,

  mount(root, exercise, controls) {
    const buttons = [...root.querySelectorAll('[data-option]')];
    const answerIndex = exercise.options.findIndex((option) => option.zh === exercise.answer);

    const check = (chosen) => {
      buttons.forEach((button) => (button.disabled = true));
      buttons[chosen].classList.add('is-wrong');
      buttons[answerIndex].classList.remove('is-wrong');
      buttons[answerIndex].classList.add('is-correct');
      return chosen === answerIndex;
    };

    buttons.forEach((button, i) =>
      button.addEventListener('click', () => {
        buttons.forEach((other) => other.classList.toggle('is-selected', other === button));
        // Dans un texte à trou, entendre le mot ne donne pas la réponse, mais gêne la lecture.
        if (exercise.optionsIn === 'zh' && !exercise.stimulus.gap) speak(exercise.options[i].zh);
        controls.ready(() => check(i));
      }),
    );
    mountStimulus(root, exercise.stimulus, controls);
  },
};

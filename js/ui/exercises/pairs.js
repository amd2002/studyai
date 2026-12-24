import { speak } from '../../services/audio.js';
import { playEffect } from '../../services/effects.js';
import { html } from '../html.js';

const WRONG_FLASH_MS = 600;

export const pairs = {
  action: 'Continuer',

  render: ({ left, right }) =>
    html`<div class="pairs">
      <div>
        ${left.map(
          (word) =>
            html`<button class="card-button" data-side="left" data-word="${word.zh}">
              <span class="zh zh-small" lang="zh">${word.zh}</span><small>${word.py}</small>
            </button>`,
        )}
      </div>
      <div>
        ${right.map(
          (word) =>
            html`<button class="card-button" data-side="right" data-word="${word.zh}">
              ${word.fr}
            </button>`,
        )}
      </div>
    </div>`,

  mount(root, exercise, controls) {
    const selected = { left: null, right: null };
    let remaining = exercise.left.length;

    const clearSelection = () => {
      for (const side of ['left', 'right']) {
        selected[side]?.classList.remove('is-selected');
        selected[side] = null;
      }
    };

    const accept = (buttons) => {
      playEffect('match');
      buttons.forEach((button) => {
        button.classList.add('is-correct', 'is-matched');
        button.disabled = true;
      });
      remaining--;
      if (!remaining) controls.ready(null);
    };

    const reject = (buttons) => {
      playEffect('failure');
      controls.recordMistake(buttons[0].dataset.word);
      buttons.forEach((button) => {
        button.classList.add('is-wrong');
        setTimeout(() => button.classList.remove('is-wrong'), WRONG_FLASH_MS);
      });
    };

    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-side]');
      if (!button) return;
      const { side, word } = button.dataset;
      selected[side]?.classList.remove('is-selected');
      selected[side] = button;
      button.classList.add('is-selected');
      if (side === 'left') speak(word);
      if (!selected.left || !selected.right) return;

      const buttons = [selected.left, selected.right];
      const isPair = buttons[0].dataset.word === buttons[1].dataset.word;
      clearSelection();
      if (isPair) accept(buttons);
      else reject(buttons);
    });
  },
};

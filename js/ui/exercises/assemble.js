import { html } from '../html.js';

/** Puzzle : choisir les morceaux d'un caractère, dans l'ordre où on les écrit. */
export const assemble = {
  action: 'Vérifier',

  render: ({ meaning, pieces, answer }) =>
    html`<p class="assemble-meaning">${meaning}</p>
      <div class="slots">
        ${answer.map(
          (_, i) =>
            html`<button class="slot" data-slot="${i}" lang="zh" aria-label="Case ${i + 1}">
              ?
            </button>`,
        )}
      </div>
      <div class="pieces">
        ${pieces.map(
          ({ zh, py }, i) =>
            html`<button class="card-button" data-piece="${i}">
              <span class="zh zh-medium" lang="zh">${zh}</span><small>${py}</small>
            </button>`,
        )}
      </div>`,

  mount(root, { pieces, answer }, controls) {
    const slots = [...root.querySelectorAll('[data-slot]')];
    const buttons = [...root.querySelectorAll('[data-piece]')];
    let picked = [];

    const check = () => {
      [...slots, ...buttons].forEach((button) => (button.disabled = true));
      const isRight = (i) => pieces[picked[i]].zh === answer[i];
      slots.forEach((slot, i) => slot.classList.add(isRight(i) ? 'is-correct' : 'is-wrong'));
      return answer.every((_, i) => isRight(i));
    };

    const update = () => {
      slots.forEach((slot, i) => {
        slot.textContent = pieces[picked[i]]?.zh ?? '?';
        slot.classList.toggle('is-filled', i < picked.length);
      });
      buttons.forEach((button, i) => (button.disabled = picked.includes(i)));
      if (picked.length === answer.length) controls.ready(check);
      else controls.notReady();
    };

    buttons.forEach((button, i) =>
      button.addEventListener('click', () => {
        if (picked.length === answer.length) return;
        picked = [...picked, i];
        update();
      }),
    );
    slots.forEach((slot, i) =>
      slot.addEventListener('click', () => {
        picked = picked.filter((_, position) => position !== i);
        update();
      }),
    );
  },
};

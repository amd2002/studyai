import { speak } from '../../services/audio.js';
import { entry, listenButton } from '../components.js';
import { html } from '../html.js';

/** Se rappeler sans choix proposés : on cherche, on regarde, puis on se note honnêtement. */
export const recall = {
  action: 'Voir la réponse',

  render: ({ from, reveal }) =>
    html`<div class="panel learn-card">
        ${
          from === 'fr'
            ? html`<p class="recall-meaning">${reveal.fr}</p>`
            : html`<p class="zh zh-huge" lang="zh">${reveal.zh}</p>`
        }
      </div>
      <div class="recall-answer" hidden>
        <div class="panel learn-card">${entry(reveal, 'large')} ${listenButton(reveal.zh)}</div>
        <div class="recall-grades">
          <button class="button-outline" data-grade="false">Pas encore</button>
          <button class="button-outline is-known" data-grade="true">Je savais</button>
        </div>
      </div>`,

  mount(root, { reveal }, controls) {
    const answer = root.querySelector('.recall-answer');
    controls.ready(() => {
      answer.hidden = false;
      answer.scrollIntoView({ block: 'nearest' });
      controls.notReady();
      speak(reveal.zh);
      return null; // La note vient des deux boutons.
    });
    answer.addEventListener('click', ({ target }) => {
      const { grade } = target.closest('button')?.dataset ?? {};
      if (grade) controls.grade(grade === 'true');
    });
  },
};

import { speak } from '../../services/audio.js';
import { entry, glossList, listenButton } from '../components.js';
import { html } from '../html.js';

/** Fiche à lire et à écouter avant les questions : une phrase et son mot à mot, ou un mot. */
export const learn = {
  action: 'J’ai compris',

  render: ({ item, gloss, example }) =>
    html`<div class="panel learn-card">
        ${entry(item, gloss ? 'medium' : 'huge')} ${listenButton(item.zh)}
        ${gloss && glossList(gloss)}
      </div>
      ${example && html`<div class="learn-example">${entry(example, 'small')}</div>`}`,

  mount(_root, { item }, controls) {
    speak(item.zh);
    controls.ready(null);
  },
};

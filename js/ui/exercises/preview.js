import { wordRows } from '../components.js';
import { html } from '../html.js';

/** Les mots d'une partie, montrés avant d'être demandés. Toucher un mot le fait entendre. */
export const preview = {
  action: 'Jouer',
  render: ({ words }) => html`${wordRows(words)}`,
  mount: (_root, _exercise, controls) => controls.ready(null),
};

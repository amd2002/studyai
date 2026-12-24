import { annotatedSentence, entry, listenButton, moreExamples } from '../components.js';
import { html } from '../html.js';

export const grammar = {
  action: 'Compris',

  render: ({ point, sentence }) =>
    html`<div class="panel">
      ${entry({ zh: point.pattern, py: point.py, fr: point.fr }, 'medium')}
      <div class="panel-example">
        ${annotatedSentence(sentence)}
        <p>${sentence.fr}</p>
        ${listenButton(sentence.zh)}
      </div>
      ${moreExamples(point)}
    </div>`,

  mount(_root, _exercise, controls) {
    controls.ready(null);
  },
};

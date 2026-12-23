import { loadStrokes } from '../../services/strokes.js';
import { speechBubble } from '../components.js';
import { html } from '../html.js';

const MAX_MISTAKES_FROM_MEMORY = 2;
const PADDING = 16;

/** Hanzi Writer veut des couleurs calculées, pas des variables CSS. */
function cssColor(element, variable) {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable})`;
  element.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

function wordToWrite({ char, withModel, reveal }) {
  return withModel ? reveal.zh : reveal.zh.replaceAll(char, '＿');
}

export const write = {
  action: 'Continuer',

  render: (exercise) =>
    html` ${speechBubble(
        html`<p class="zh zh-medium" lang="zh">${wordToWrite(exercise)}</p>
          <p class="pinyin">${exercise.reveal.py}</p>
          <p>${exercise.reveal.fr}</p>`,
      )}
      <div class="writing-pad is-loading" role="img" aria-label="Zone de tracé"></div>
      <button class="button-link writing-help" data-action="help">
        ${exercise.withModel ? 'Montre-moi l’ordre des traits' : 'Je ne sais plus'}
      </button>`,

  mount(root, exercise, controls) {
    const pad = root.querySelector('.writing-pad');
    const help = root.querySelector('[data-action="help"]');
    const skip = () => controls.skip(`Le tracé de ${exercise.char} n’a pas pu être chargé.`);
    if (!globalThis.HanziWriter) return skip();

    const finish = (correct) => {
      help.hidden = true;
      controls.resolve(correct);
    };

    const size = pad.clientWidth;
    const writer = globalThis.HanziWriter.create(pad, exercise.char, {
      width: size,
      height: size,
      padding: PADDING,
      showCharacter: false,
      showOutline: exercise.withModel,
      strokeColor: cssColor(pad, '--ink'),
      outlineColor: cssColor(pad, '--model'),
      drawingColor: cssColor(pad, '--red'),
      highlightColor: cssColor(pad, '--gold'),
      drawingWidth: 22,
      showHintAfterMisses: exercise.withModel ? 1 : 2,
      charDataLoader: (char, onLoad, onError) => {
        loadStrokes(char).then((strokes) => {
          pad.classList.remove('is-loading');
          onLoad(strokes);
        }, onError);
      },
      onLoadCharDataError: () => pad.isConnected && skip(),
    });

    const startQuiz = () =>
      writer.quiz({
        onComplete: ({ totalMistakes }) =>
          finish(exercise.withModel || totalMistakes <= MAX_MISTAKES_FROM_MEMORY),
      });

    const demonstrate = () => {
      help.disabled = true;
      writer.animateCharacter({
        onComplete: () => {
          if (!pad.isConnected) return;
          help.disabled = false;
          writer.hideCharacter();
          writer.showOutline();
          startQuiz();
        },
      });
    };

    help.addEventListener('click', () => {
      writer.cancelQuiz();
      if (exercise.withModel) return demonstrate();
      writer.animateCharacter();
      return finish(false);
    });
    return startQuiz();
  },
};

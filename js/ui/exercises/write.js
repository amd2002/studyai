import { LAST_COPY } from '../../core/exercises.js';
import { syllablesOf } from '../../core/tokenizer.js';
import { loadStrokes } from '../../services/strokes.js';
import { listenButton } from '../components.js';
import { html } from '../html.js';

/** Au-delà, le caractère n'est pas encore su. Un indice compte comme une erreur. */
const MAX_MISTAKES_FROM_MEMORY = 2;
const PADDING = 16;
/** Le temps de voir le caractère fini avant la copie suivante. */
const BETWEEN_COPIES_MS = 700;

/** Hanzi Writer veut des couleurs calculées, pas des variables CSS. */
function cssColor(element, variable) {
  const probe = document.createElement('span');
  probe.style.color = `var(${variable})`;
  element.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

/** Le mot, une case par caractère, chacune avec son pinyin. Celle à écrire est en valeur. */
function wordTiles({ char, withModel, reveal }) {
  const syllables = syllablesOf(reveal);
  const tiles = [...reveal.zh].map((zh, i) => {
    const isTarget = zh === char;
    return html`<div class="tile ${isTarget ? 'is-target' : ''}">
      <b lang="zh">${isTarget && !withModel ? '?' : zh}</b>
      ${syllables && html`<small>${syllables[i]}</small>`}
    </div>`;
  });
  return html`<div>
    <div class="tiles">${tiles}</div>
    ${!syllables && html`<p class="pinyin">${reveal.py}</p>`}
  </div>`;
}

export const write = {
  action: 'Continuer',

  render: (exercise) =>
    html`<div class="write-word">
        ${wordTiles(exercise)}
        <div>
          <p class="write-meaning">${exercise.reveal.fr}</p>
          ${listenButton(exercise.reveal.zh)}
        </div>
      </div>
      <div class="writing-pad is-loading" role="img" aria-label="Zone de tracé"></div>
      <p class="write-status" role="status"></p>
      <div class="write-actions">
        <button class="button-outline" data-action="hint">Un indice</button>
        <button class="button-outline" data-action="help">
          ${exercise.withModel ? 'Revoir l’ordre' : 'Je ne sais plus'}
        </button>
      </div>`,

  mount(root, exercise, controls) {
    const pad = root.querySelector('.writing-pad');
    const status = root.querySelector('.write-status');
    const actions = root.querySelector('.write-actions');
    const skip = () => controls.skip(`Le tracé de ${exercise.char} n’a pas pu être chargé.`);
    if (!globalThis.HanziWriter) return skip();

    let strokeCount = 0;
    let strokeIndex = 0;
    let hints = 0;

    const isLastCopy = exercise.copy === LAST_COPY;
    const showsOutline = exercise.withModel && !isLastCopy;
    const remaining = () => strokeCount - exercise.startAt;
    const showStroke = (note = '') => {
      status.textContent = `Trait ${strokeIndex + 1} sur ${strokeCount}${note}`;
    };

    const finish = (correct) => {
      actions.hidden = true;
      status.textContent = correct
        ? `${remaining()} traits, dans le bon ordre`
        : 'Regarde l’ordre des traits. On le réécrira ensemble.';
      if (exercise.copy && !isLastCopy) setTimeout(() => controls.grade(true), BETWEEN_COPIES_MS);
      else controls.resolve(correct);
    };

    const size = pad.clientWidth;
    const writer = globalThis.HanziWriter.create(pad, exercise.char, {
      width: size,
      height: size,
      padding: PADDING,
      showCharacter: false,
      showOutline: showsOutline,
      strokeColor: cssColor(pad, '--ink'),
      outlineColor: cssColor(pad, '--model'),
      drawingColor: cssColor(pad, '--red'),
      highlightColor: cssColor(pad, '--gold'),
      drawingWidth: 22,
      strokeAnimationSpeed: 1.6,
      delayBetweenStrokes: 120,
      strokeHighlightSpeed: 0.6, // Assez lent pour voir où commence le trait.
      showHintAfterMisses: exercise.withModel ? 1 : 2,
      charDataLoader: (char, onLoad, onError) => {
        loadStrokes(char).then((data) => {
          pad.classList.remove('is-loading');
          strokeCount = data.strokes.length;
          onLoad(data);
        }, onError);
      },
      onLoadCharDataError: () => pad.isConnected && skip(),
    });

    const startQuiz = async () => {
      strokeIndex = exercise.startAt;
      await writer.quiz({
        quizStartStrokeNum: exercise.startAt,
        onCorrectStroke: ({ strokeNum, strokesRemaining }) => {
          strokeIndex = strokeNum + 1;
          if (strokesRemaining) showStroke();
        },
        onMistake: () => showStroke(' : pas celui-là, essaie encore'),
        onComplete: ({ totalMistakes }) =>
          finish(exercise.withModel || totalMistakes + hints <= MAX_MISTAKES_FROM_MEMORY),
      });
      if (pad.isConnected && strokeCount) showStroke();
    };

    /** Montre l'ordre des traits, puis laisse écrire. Toucher la case passe la démonstration. */
    const demonstrate = () => {
      let isOver = false;
      const startWriting = () => {
        if (isOver || !pad.isConnected) return;
        isOver = true;
        pad.removeEventListener('pointerdown', startWriting);
        actions.classList.remove('is-waiting');
        writer.hideCharacter({ duration: 0 });
        if (showsOutline) writer.showOutline({ duration: 0 });
        startQuiz();
      };
      actions.classList.add('is-waiting');
      status.textContent = 'Regarde l’ordre des traits';
      pad.addEventListener('pointerdown', startWriting);
      writer.animateCharacter({ onComplete: startWriting });
    };

    root.querySelector('[data-action="hint"]').addEventListener('click', () => {
      hints++;
      writer.highlightStroke(strokeIndex);
    });
    root.querySelector('[data-action="help"]').addEventListener('click', () => {
      writer.cancelQuiz();
      if (exercise.withModel) return demonstrate();
      writer.animateCharacter();
      return finish(false);
    });
    // Pas de démonstration si elle vient d'être vue : caractère commencé, deuxième copie.
    const isFirstLook = exercise.withModel && !exercise.startAt && !(exercise.copy > 1);
    return isFirstLook ? demonstrate() : startQuiz();
  },
};

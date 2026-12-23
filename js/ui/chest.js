import { PATH, isChestReady, stepId } from '../core/path.js';
import { addXp, completeStep } from '../core/progress.js';
import { playEffect } from '../services/effects.js';
import { getProgress, saveProgress } from '../services/store.js';
import { confetti } from './components.js';
import { html } from './html.js';
import { chestIcon } from './icons.js';
import { hideOverlay, showScreen } from './overlay.js';
import { toast } from './toast.js';

const CHEST_XP = 20;

export function openChest(courseId, chestKey, { onClose }) {
  const progress = getProgress();
  const chest = PATH.find((step) => step.key === chestKey);
  const id = stepId(courseId, chestKey);
  if (progress.done[id]) return toast('Tu as déjà ouvert ce coffre.');
  if (!isChestReady(progress, courseId, chest)) {
    return toast('Finis les leçons au-dessus pour ouvrir ce coffre.');
  }

  completeStep(progress, id);
  addXp(progress, CHEST_XP);
  saveProgress();
  playEffect('success');

  const close = () => {
    hideOverlay();
    onClose();
  };
  return showScreen({
    content: html`${confetti()}
      <div class="celebration">
        ${chestIcon(true)}
        <h2>+${CHEST_XP} XP</h2>
        <p>Coffre ouvert, continue comme ça.</p>
      </div>`,
    action: 'Continuer',
    onPrimary: close,
    onClose: close,
  });
}

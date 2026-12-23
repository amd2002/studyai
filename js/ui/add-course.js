import { COURSE_PROMPT, newCourseId, parseCourse } from '../core/course.js';
import { parseLooseJson } from '../core/loose-json.js';
import { MAX_PHOTOS, explainError, isInsideClaude, makeCourse } from '../services/course-maker.js';
import { read, write } from '../services/local-storage.js';
import { addCourse } from '../services/store.js';
import { html } from './html.js';
import { hideOverlay, setPrimary, showScreen } from './overlay.js';
import { mountPhotoPicker, photoPicker } from './photo-picker.js';
import { toast } from './toast.js';

/**
 * Ajouter un cours. Dans Claude : une photo suffit.
 * Hors de Claude : on copie la demande dans Claude, puis on colle sa réponse.
 *
 * @param {{ onClose: () => void, onAdded: (course: import('../core/course.js').Course) => void }} options
 */
export function openAddCourse(options) {
  if (isInsideClaude()) openPhotoForm(options);
  else openPasteForm(options);
}

const DRAFT_KEY = 'studyai-zh-v1-draft';
const ACTION = 'Créer les leçons';

function finish(course, onAdded) {
  addCourse(course);
  hideOverlay();
  onAdded(course);
  toast('Cours ajouté à ton parcours.');
}

function openPhotoForm({ onClose, onAdded }) {
  /** @type {AbortController | null} */
  let request = null;
  let closeWasAsked = false;

  const close = () => {
    if (request && !closeWasAsked) {
      closeWasAsked = true;
      toast('Claude travaille encore. Appuie encore sur × pour arrêter.');
      return;
    }
    request?.abort();
    picker.release();
    hideOverlay();
    onClose();
  };

  const draft = read(DRAFT_KEY) ?? '';
  const root = showScreen({
    content: html`<div class="course-form">
      <p class="prompt">Ajouter un cours</p>
      ${photoPicker(MAX_PHOTOS)}
      <details ${draft && html`open`}>
        <summary>Ou coller le texte</summary>
        <textarea id="course-text" aria-label="Texte du cours">${draft}</textarea>
      </details>
      <p class="status" role="status"></p>
    </div>`,
    action: ACTION,
    onPrimary: () => (request ? request.abort() : create()),
    onClose: close,
  });

  const textarea = root.querySelector('#course-text');
  const status = root.querySelector('.status');
  const picker = mountPhotoPicker(root, { maximum: MAX_PHOTOS, onChange: updateAction });

  function updateAction() {
    const hasContent = Boolean(picker?.getPhotos().length || textarea.value.trim());
    if (!request) setPrimary({ label: ACTION, enabled: hasContent });
  }

  async function create() {
    request = new AbortController();
    closeWasAsked = false;
    setPrimary({ label: 'Arrêter' });
    root.classList.add('is-working');
    status.textContent = 'Claude lit ta leçon. Compte une ou deux minutes, garde l’app ouverte.';
    try {
      const course = await makeCourse({
        text: textarea.value.trim(),
        photos: picker.getPhotos(),
        signal: request.signal,
        onProgress: (count) => {
          status.textContent = `Claude écrit tes leçons (${count} éléments)`;
        },
      });
      write(DRAFT_KEY, '');
      picker.release();
      finish(course, onAdded);
    } catch (error) {
      // L'écran a pu être fermé pendant l'attente : ne pas toucher au suivant.
      if (!root.isConnected) return;
      request = null;
      root.classList.remove('is-working');
      status.textContent = explainError(error);
      updateAction();
    }
  }

  textarea.addEventListener('input', () => {
    write(DRAFT_KEY, textarea.value);
    updateAction();
  });
  updateAction();
}

function openPasteForm({ onClose, onAdded }) {
  const root = showScreen({
    content: html`<div class="course-form">
      <p class="prompt">Ajouter un cours</p>
      <ol class="steps">
        <li>
          Copie la demande.
          <button class="button-outline" data-action="copy">Copier la demande</button>
        </li>
        <li>Colle-la dans l’app Claude avec la photo ou le texte de ta leçon, puis envoie.</li>
        <li>Copie toute la réponse de Claude et colle-la ici.</li>
      </ol>
      <label for="course-answer">Réponse de Claude</label>
      <textarea id="course-answer"></textarea>
      <p class="status" role="status"></p>
    </div>`,
    action: ACTION,
    onPrimary: create,
    onClose: () => {
      hideOverlay();
      onClose();
    },
  });
  const status = root.querySelector('.status');

  function create() {
    const answer = root.querySelector('#course-answer').value;
    const course = parseCourse(parseLooseJson(answer), newCourseId());
    if (course) finish(course, onAdded);
    else status.textContent = 'Je ne reconnais pas cette réponse. Copie-la en entier.';
  }

  root.querySelector('[data-action="copy"]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(COURSE_PROMPT);
      status.textContent = 'Demande copiée. Colle-la maintenant dans Claude.';
    } catch {
      status.textContent = 'La copie est bloquée ici. Essaie depuis ton navigateur.';
    }
  });
}

import { COURSE_PROMPT, newCourseId, parseCourse } from '../core/course.js';
import { parseLooseJson } from '../core/loose-json.js';
import { MAX_PHOTOS, explainError, isInsideClaude, makeCourse } from '../services/course-maker.js';
import { read, write } from '../services/local-storage.js';
import { getSelectedSubject } from '../services/selected-subject.js';
import { addCourse } from '../services/store.js';
import { html } from './html.js';
import { hideOverlay, setPrimary, showScreen } from './overlay.js';
import { mountPhotoPicker, photoPicker } from './photo-picker.js';
import { toast } from './toast.js';

/**
 * Ajouter un cours. Dans Claude : une photo suffit.
 * Hors de Claude : on envoie la photo à Claude dans la conversation du projet, et le cours
 * arrive dans l'app. Le copier-coller reste possible sans passer par le projet.
 *
 * @param {{ onClose: () => void, onAdded: (course: import('../core/course.js').Course) => void, onSearch: () => Promise<number> }} options
 */
export function openAddCourse(options) {
  if (isInsideClaude()) openPhotoForm(options);
  else openReceiveForm(options);
}

const DRAFT_KEY = 'studyai-zh-v1-draft';
const ACTION = 'Créer les leçons';

const chosenSubject = () => {
  const { name } = getSelectedSubject();
  return html`<p class="note">
    Matière : <span lang="zh">${name.zh}</span> (${name.py}, ${name.fr})
  </p>`;
};

/** Le cours va dans la matière ouverte dans le parcours. */
function finish(newCourse, onAdded) {
  const course = { ...newCourse, subject: getSelectedSubject().id };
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
      ${chosenSubject()} ${photoPicker(MAX_PHOTOS)}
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

function openReceiveForm({ onClose, onAdded, onSearch }) {
  const close = () => {
    hideOverlay();
    onClose();
  };
  const root = showScreen({
    content: html`<div class="course-form">
      <p class="prompt">Ajouter un cours</p>
      <ol class="steps">
        <li>Prends en photo toutes les pages de la leçon.</li>
        <li>
          Envoie-les dans ta conversation Claude, avec le nom du livre et « c’est tout pour cette
          leçon ».
        </li>
        <li>Quand Claude te dit que la leçon est prête, cherche-la ici.</li>
      </ol>
      <p class="note">
        Pour un tableau de la classe : une photo, le nom de la matière et « note de classe ».
      </p>
      <p class="status" role="status"></p>
      <details>
        <summary>Coller une réponse de Claude</summary>
        ${chosenSubject()}
        <button class="button-outline" data-action="copy">Copier la demande pour Claude</button>
        <textarea id="course-answer" aria-label="Réponse de Claude"></textarea>
        <button class="button-outline" data-action="paste">Ajouter cette réponse</button>
      </details>
    </div>`,
    action: 'Chercher les nouveaux cours',
    onPrimary: search,
    onClose: close,
  });
  const status = root.querySelector('.status');

  async function search() {
    status.textContent = 'Recherche…';
    try {
      const count = await onSearch();
      if (count && root.isConnected) close();
      else
        status.textContent =
          'Pas de nouveau cours. Attends que Claude te dise que la leçon est prête.';
    } catch {
      status.textContent = 'Pas de réseau. Tes cours actuels marchent quand même.';
    }
  }

  root.querySelector('[data-action="paste"]').addEventListener('click', () => {
    const answer = root.querySelector('#course-answer').value;
    const course = parseCourse(parseLooseJson(answer), newCourseId());
    if (course) finish(course, onAdded);
    else status.textContent = 'Je ne reconnais pas cette réponse. Copie-la en entier.';
  });
  root.querySelector('[data-action="copy"]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(COURSE_PROMPT);
      status.textContent = 'Demande copiée. Colle-la maintenant dans Claude.';
    } catch {
      status.textContent = 'La copie est bloquée ici. Essaie depuis ton navigateur.';
    }
  });
}

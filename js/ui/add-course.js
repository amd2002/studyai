import { COURSE_PROMPT, newCourseId, parseCourse } from '../core/course.js';
import { parseLooseJson } from '../core/loose-json.js';
import {
  canMakeCourses,
  explainError,
  getMaxPhotos,
  makeCourse,
} from '../services/course-maker.js';
import { read, write } from '../services/local-storage.js';
import { addCourse } from '../services/store.js';
import { html } from './html.js';
import { hideOverlay, setPrimary, showScreen } from './overlay.js';
import { toast } from './toast.js';

/**
 * Deux façons d'ajouter un cours :
 * - dans Claude : la page demande directement à Claude ;
 * - partout : on copie la demande dans Claude, puis on colle sa réponse ici.
 */
const DRAFT_KEY = 'studyai-zh-v1-draft';

const directForm = (maxPhotos) =>
  html` <p>
      Colle le texte de ta leçon${maxPhotos > 0 && ', ou choisis des photos de ton livre'}. Claude
      en tire les mots, la grammaire et les phrases.
    </p>
    <label for="course-text">Texte du cours</label>
    <textarea id="course-text" placeholder="Colle ici le texte chinois">
${read(DRAFT_KEY)}</textarea>
    ${
      maxPhotos > 0 &&
      html`<label for="course-photos">Photos (${maxPhotos} au maximum)</label>
        <input type="file" id="course-photos" accept="image/jpeg,image/png,image/webp" multiple />`
    }`;

const pasteForm = html` <ol class="steps">
    <li>
      Copie la demande.
      <button class="button-outline" data-action="copy">Copier la demande</button>
    </li>
    <li>Colle-la dans l’app Claude avec la photo ou le texte de ta leçon, puis envoie.</li>
    <li>Copie toute la réponse de Claude et colle-la ici.</li>
  </ol>
  <label for="course-answer">Réponse de Claude</label>
  <textarea id="course-answer" placeholder="Colle ici la réponse"></textarea>`;

export function openAddCourse({ onClose, onAdded, mode = canMakeCourses() ? 'direct' : 'paste' }) {
  let request = null;
  const isDirect = mode === 'direct';

  const close = () => {
    request?.abort();
    hideOverlay();
    onClose();
  };

  const root = showScreen({
    content: html`<div class="course-form">
      <p class="prompt">Ajouter un cours</p>
      ${isDirect ? directForm(getMaxPhotos()) : pasteForm}
      <p class="status" role="status"></p>
      ${
        canMakeCourses() &&
        html`<button class="button-link" data-action="switch">
          ${isDirect ? 'Coller une réponse de Claude à la place' : 'Laisser Claude lire mon cours'}
        </button>`
      }
    </div>`,
    action: 'Créer l’unité',
    onPrimary: () => (isDirect ? createDirectly() : createFromAnswer()),
    onClose: close,
  });
  const status = root.querySelector('.status');
  const show = (message) => (status.textContent = message);

  function finish(course) {
    addCourse(course);
    hideOverlay();
    onAdded(course);
    toast('Cours ajouté à ton parcours.');
  }

  async function createDirectly() {
    if (request) return request.abort();
    const text = root.querySelector('#course-text').value.trim();
    const files = root.querySelector('#course-photos')?.files ?? [];
    const photos = [...files].slice(0, getMaxPhotos());
    if (!text && !photos.length) return show('Colle un texte ou choisis une photo d’abord.');

    request = new AbortController();
    setPrimary({ label: 'Arrêter' });
    show('Claude lit ton cours. Ça peut prendre une ou deux minutes, garde la page ouverte.');
    try {
      const course = await makeCourse({
        text,
        photos,
        signal: request.signal,
        onProgress: (count) => show(`Claude écrit l’unité (${count} éléments)`),
      });
      write(DRAFT_KEY, '');
      if (root.isConnected) return finish(course);
      return addCourse(course);
    } catch (error) {
      request = null;
      setPrimary({ label: 'Créer l’unité' });
      return show(explainError(error));
    }
  }

  function createFromAnswer() {
    const answer = root.querySelector('#course-answer').value;
    if (!answer.trim()) return show('Colle d’abord la réponse de Claude.');
    const course = parseCourse(parseLooseJson(answer), newCourseId());
    if (course) return finish(course);
    return show(
      'Je ne reconnais pas cette réponse. Copie-la en entier, de la première à la dernière accolade.',
    );
  }

  root.querySelector('#course-text')?.addEventListener('input', (event) => {
    write(DRAFT_KEY, event.target.value);
  });
  root.querySelector('[data-action="copy"]')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(COURSE_PROMPT);
      show('Demande copiée. Colle-la maintenant dans Claude.');
    } catch {
      show('La copie est bloquée ici. Essaie depuis ton navigateur.');
    }
  });
  root.querySelector('[data-action="switch"]')?.addEventListener('click', () => {
    request?.abort();
    openAddCourse({ onClose, onAdded, mode: isDirect ? 'paste' : 'direct' });
  });
}

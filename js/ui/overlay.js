/**
 * Écran plein posé sur l'accueil : leçon, lecture d'un cours, ajout d'un cours.
 * Le contenu est recréé à chaque `showScreen`, donc ses écouteurs partent avec lui.
 */
const byId = (id) => document.getElementById(id);
const overlay = byId('overlay');
const progress = byId('overlay-progress');
const progressBar = byId('overlay-progress-bar');
const body = byId('overlay-body');
const footer = byId('overlay-footer');
const feedback = byId('feedback');
const primary = byId('primary-action');

/** Un double appui sur « Vérifier » ne doit pas faire sauter la correction. */
const DOUBLE_TAP_MS = 400;
let feedbackShownAt = 0;

let handlers = { onPrimary: () => {}, onClose: () => {} };

primary.addEventListener('click', () => {
  if (Date.now() - feedbackShownAt >= DOUBLE_TAP_MS) handlers.onPrimary();
});
byId('overlay-close').addEventListener('click', () => handlers.onClose());

/**
 * @param {object} screen
 * @param {number | null} [screen.progress]  de 0 à 1 ; null cache la barre
 * @param {string | null} [screen.action]    texte du bouton ; null cache le bas de l'écran
 * @param {string} [screen.theme]  couleur de l'écran, par exemple « violet »
 * @returns {HTMLElement} le conteneur du contenu
 */
export function showScreen({
  content,
  progress: ratio = null,
  action = null,
  theme,
  onPrimary,
  onClose,
}) {
  handlers = { onPrimary: onPrimary ?? (() => {}), onClose };
  overlay.hidden = false;
  overlay.className = theme ? `theme-${theme}` : '';
  document.body.classList.add('is-locked');

  progress.classList.toggle('is-invisible', ratio === null);
  progressBar.style.width = `${(ratio ?? 0) * 100}%`;

  footer.hidden = action === null;
  footer.className = 'overlay-footer';
  feedback.hidden = true;
  setPrimary({ label: action ?? '', enabled: true });

  const root = document.createElement('div');
  root.innerHTML = String(content);
  body.replaceChildren(root);
  body.scrollTop = 0;
  return root;
}

export function setPrimary({ label, enabled }) {
  if (label !== undefined) primary.textContent = label;
  if (enabled !== undefined) primary.disabled = !enabled;
}

export function showFeedback({ correct, content }) {
  feedbackShownAt = Date.now();
  footer.classList.add(correct ? 'is-correct' : 'is-wrong');
  feedback.innerHTML = String(content);
  feedback.hidden = false;
}

export function hideOverlay() {
  overlay.hidden = true;
  document.body.classList.remove('is-locked');
  body.replaceChildren();
}

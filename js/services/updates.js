/**
 * Met l'app à jour toute seule, sans la fermer.
 * `version.json` est minuscule : on le lit souvent, et on ne télécharge que ce qui a changé.
 */
const CHECK_EVERY_MS = 2 * 60 * 1000;
const MINIMUM_GAP_MS = 15 * 1000;

/** Absente quand on travaille sur les modules, sans `npm run build`. */
const currentPage = document.querySelector('meta[name="version"]')?.content;

let lastCheck = 0;
let knownCourses = null;
let isPageReady = false;

async function readVersion() {
  const response = await fetch('version.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Version indisponible (${response.status})`);
  return response.json();
}

/** Garde la nouvelle page sur le téléphone. Faux si le serveur donne encore l'ancienne. */
async function downloadPage(version) {
  const response = await fetch('./', { cache: 'reload' });
  return response.ok && (await response.text()).includes(version);
}

/**
 * @param {{ onPageReady: () => void, onNewCourses: () => Promise<unknown> }} callbacks
 *   onPageReady : la nouvelle version s'affichera au prochain rechargement.
 */
export function watchUpdates({ onPageReady, onNewCourses }) {
  if (!currentPage) return;

  async function check() {
    if (document.hidden || isPageReady || Date.now() - lastCheck < MINIMUM_GAP_MS) return;
    lastCheck = Date.now();
    const { page, courses } = await readVersion();
    if (knownCourses && courses !== knownCourses) await onNewCourses();
    knownCourses = courses;
    if (page === currentPage || !(await downloadPage(page))) return;
    isPageReady = true;
    onPageReady();
  }

  // Sans réseau, on réessaiera au prochain passage.
  const checkQuietly = () => check().catch(() => {});
  document.addEventListener('visibilitychange', checkQuietly);
  setInterval(checkQuietly, CHECK_EVERY_MS);
  checkQuietly();
}

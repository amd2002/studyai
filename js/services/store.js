import { parseCourse } from '../core/course.js';
import { emptyProgress, mergeProgress } from '../core/progress.js';
import { stableJson } from '../core/stable-json.js';
import { useCapability } from './claude.js';
import { readJson, write } from './local-storage.js';
import { RemoteWriter } from './remote-writer.js';

/**
 * État de l'app, gardé à deux endroits : sur l'appareil (immédiat) et sur le compte.
 * Changer SPACE fait repartir l'app de zéro, sans effacer les données précédentes.
 */
const SPACE = 'v2';
const KEY = `studyai-zh-${SPACE}`;
const PROGRESS_DOC = 'progress';

let progress = emptyProgress();
let courses = [];
let deletedIds = [];

/** @type {RemoteWriter | null} null tant que le compte n'a pas répondu */
let remote = null;
let syncStatus = 'local';
const listeners = new Set();

export const getProgress = () => progress;
export const getCourses = () => courses;
export const findCourse = (id) => courses.find((course) => course.id === id);
/** @returns {'local' | 'synced' | 'error'} */
export const getSyncStatus = () => syncStatus;
export const onChange = (listener) => listeners.add(listener);

const notify = () => listeners.forEach((listener) => listener());

export function saveLocally() {
  write(KEY, JSON.stringify({ progress, courses, deletedIds }));
}

export function saveProgress() {
  saveLocally();
  remote?.save(PROGRESS_DOC, progress);
}

export function addCourse(course) {
  courses = [...courses, course];
  saveLocally();
  remote?.save(course.id, course);
  notify();
}

/** Un cours publié a pu être corrigé ou complété depuis sa réception. */
function updateCourse(course) {
  const current = findCourse(course.id);
  if (!current || stableJson(current) === stableJson(course)) return;
  courses = courses.map((known) => (known === current ? course : known));
  saveLocally();
  remote?.save(course.id, course);
  notify();
}

/** Met à jour les cours publiés déjà reçus et ajoute les autres. @returns {import('../core/course.js').Course[]} les nouveaux cours */
export function receiveCourses(published) {
  published.forEach(updateCourse);
  const isNew = ({ id }) => !findCourse(id) && !deletedIds.includes(id);
  const received = published.filter(isNew);
  received.forEach(addCourse);
  return received;
}

export function removeCourse(id) {
  courses = courses.filter((course) => course.id !== id);
  deletedIds = [...deletedIds, id];
  saveLocally();
  remote?.save(id, { id, deleted: true });
  notify();
}

function loadLocal() {
  const saved = readJson(KEY);
  if (!saved) return;
  progress = mergeProgress(emptyProgress(), saved.progress ?? {});
  courses = (saved.courses ?? []).map((raw) => parseCourse(raw, raw?.id)).filter(Boolean);
  deletedIds = saved.deletedIds ?? [];
}

/** Réunit ce que contient le compte et ce que contient l'appareil. */
function mergeRemote(docs) {
  progress = mergeProgress(progress, docs.get(PROGRESS_DOC) ?? {});
  const deletedElsewhere = [...docs].filter(([, data]) => data.deleted).map(([id]) => id);
  deletedIds = [...new Set([...deletedIds, ...deletedElsewhere])];

  const known = new Set(courses.map((course) => course.id));
  const received = [...docs]
    .filter(([id]) => id !== PROGRESS_DOC && !known.has(id))
    .map(([id, data]) => parseCourse(data, id))
    .filter(Boolean);
  courses = [...courses, ...received].filter((course) => !deletedIds.includes(course.id));
}

/** Envoie seulement ce que le compte n'a pas : sinon deux appareils s'écriraient sans fin. */
function uploadMissing(docs) {
  if (stableJson(progress) !== stableJson(docs.get(PROGRESS_DOC))) {
    remote.save(PROGRESS_DOC, progress);
  }
  for (const course of courses) if (!docs.has(course.id)) remote.save(course.id, course);
  for (const id of deletedIds) {
    if (!docs.get(id)?.deleted) remote.save(id, { id, deleted: true });
  }
}

async function connect() {
  const [db, user] = await Promise.all([useCapability('db'), useCapability('user')]);
  const userId = db && (await user?.id());
  if (!userId) return;

  const path = `data/users/${userId}/spaces/${SPACE}`;
  const writer = new RemoteWriter({
    write: (name, value) => db.doc(`${path}/${name}`).set(value),
    onStatus: (ok) => {
      syncStatus = ok ? 'synced' : 'error';
    },
  });

  db.collection(path).onSnapshot(
    (snapshot) => {
      // Une copie en cache peut être périmée : écrire par-dessus effacerait du travail.
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      remote = writer;
      syncStatus = 'synced';
      const docs = new Map(snapshot.docs.map((doc) => [doc.id, doc.data()]));
      const before = stableJson([progress, courses]);
      mergeRemote(docs);
      uploadMissing(docs);
      if (stableJson([progress, courses]) === before) return;
      saveLocally();
      notify();
    },
    () => {
      remote = null;
      syncStatus = 'error';
    },
  );
}

export function initStore() {
  loadLocal();
  connect().catch(() => {
    syncStatus = 'error';
  });
}

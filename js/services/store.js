import { parseCourse } from '../core/course.js';
import { emptyProgress, mergeProgress } from '../core/progress.js';
import { SEED_COURSES } from '../data/seed-courses.js';
import { useCapability } from './claude.js';
import { readJson, write } from './local-storage.js';

/**
 * État de l'app, gardé à deux endroits : sur l'appareil (immédiat) et sur le compte.
 * Une seule écriture à la fois vers le compte, pour ne pas se marcher dessus.
 */
const KEY = 'studyai-zh-v1';
const PROGRESS_DOC = 'progress';

let progress = emptyProgress();
let ownCourses = [];
let deletedIds = [];

let remote = null;
let syncStatus = 'local';
let writes = Promise.resolve();
const listeners = new Set();

export const getProgress = () => progress;
export const getCourses = () => [...SEED_COURSES, ...ownCourses];
export const findCourse = (id) => getCourses().find((course) => course.id === id);
export const isOwnCourse = (id) => ownCourses.some((course) => course.id === id);
/** @returns {'local' | 'synced' | 'error'} */
export const getSyncStatus = () => syncStatus;
export const onChange = (listener) => listeners.add(listener);

const notify = () => listeners.forEach((listener) => listener());
const plain = (value) => JSON.parse(JSON.stringify(value));

export function saveLocally() {
  write(KEY, JSON.stringify({ st: progress, mine: ownCourses, deleted: deletedIds }));
}

function saveRemotely(name, value) {
  if (!remote) return;
  const data = plain(value);
  writes = writes
    .then(() => remote.db.doc(`${remote.path}/${name}`).set(data))
    .then(() => (syncStatus = 'synced'))
    .catch(() => (syncStatus = 'error'));
}

export function saveProgress() {
  saveLocally();
  saveRemotely(PROGRESS_DOC, progress);
}

export function addCourse(course) {
  ownCourses = [...ownCourses, course];
  saveLocally();
  saveRemotely(course.id, course);
  notify();
}

export function removeCourse(id) {
  ownCourses = ownCourses.filter((course) => course.id !== id);
  deletedIds = [...deletedIds, id];
  saveLocally();
  saveRemotely(id, { id, deleted: true });
  notify();
}

function loadLocal() {
  const saved = readJson(KEY);
  if (!saved) return;
  progress = mergeProgress(emptyProgress(), saved.st ?? {});
  ownCourses = (saved.mine ?? []).map((raw) => parseCourse(raw, raw?.id)).filter(Boolean);
  deletedIds = saved.deleted ?? [];
}

function mergeRemote(docs) {
  for (const { id, data } of docs) {
    if (id === PROGRESS_DOC) progress = mergeProgress(progress, data);
    else if (data.deleted) deletedIds = [...new Set([...deletedIds, id])];
  }
  const known = new Set(ownCourses.map((course) => course.id));
  for (const { id, data } of docs) {
    if (id === PROGRESS_DOC || known.has(id)) continue;
    const course = parseCourse(data, id);
    if (course) ownCourses.push(course);
  }
  ownCourses = ownCourses.filter((course) => !deletedIds.includes(course.id));
}

/** Envoie au compte ce que seul l'appareil connaissait. */
function uploadMissing(docs) {
  const onAccount = new Map(docs.map((doc) => [doc.id, doc.data]));
  for (const course of ownCourses) {
    if (!onAccount.has(course.id)) saveRemotely(course.id, course);
  }
  for (const id of deletedIds) {
    if (!onAccount.get(id)?.deleted) saveRemotely(id, { id, deleted: true });
  }
}

async function connect() {
  const [db, user] = await Promise.all([useCapability('db'), useCapability('user')]);
  const userId = db && (await user?.id());
  if (!userId) return;

  const path = `data/users/${userId}`;
  const snapshot = await db.collection(path).get();
  // Une copie en cache peut être périmée : écrire par-dessus effacerait du travail.
  if (snapshot.metadata?.fromCache) return;

  const docs = snapshot.docs.map((doc) => ({ id: doc.id, data: plain(doc.data()) }));
  remote = { db, path };
  mergeRemote(docs);
  uploadMissing(docs);
  saveProgress();
  notify();
}

export function initStore() {
  loadLocal();
  connect().catch(() => {
    syncStatus = 'error';
    notify();
  });
}

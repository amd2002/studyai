import { isNote, parseDocument } from '../core/course.js';
import { isDigest } from '../core/digest.js';
import { sortLessons } from '../core/lesson-order.js';
import { emptyProgress, mergeProgress } from '../core/progress.js';
import { stableJson } from '../core/stable-json.js';
import { accountEmail, hasAccounts } from './account.js';
import { connectToClaude } from './claude-remote.js';
import { readJson, write } from './local-storage.js';
import { createSupabaseWriter, pullDocs } from './supabase-remote.js';

/**
 * État de l'app, gardé à deux endroits : sur l'appareil (immédiat) et sur le compte
 * (Claude dans une page Claude, Supabase dans l'app installée).
 * Changer SPACE fait repartir l'app de zéro, sans effacer les données précédentes.
 */
const SPACE = 'v2';
const KEY = `studyai-zh-${SPACE}`;
const PROGRESS_DOC = 'progress';

let progress = emptyProgress();
/** Cours, notes de classe et résumés du prof : ils se sauvegardent de la même façon. */
let courses = [];
let deletedIds = [];

/** @type {import('./remote-writer.js').RemoteWriter | null} null tant que le compte n'a pas répondu */
let remote = null;
let syncStatus = 'local';
const listeners = new Set();

export const getProgress = () => progress;
/** Rangés par numéro de leçon, et non par date d'ajout. */
export const getCourses = () =>
  sortLessons(courses.filter((course) => !isNote(course) && !isDigest(course)));
/** @returns {import('../core/course.js').Note[]} la plus récente d'abord */
export const getNotes = () => courses.filter(isNote).sort((a, b) => b.date.localeCompare(a.date));
/** @returns {import('../core/digest.js').Digest[]} */
export const getDigests = () => courses.filter(isDigest);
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
  courses = (saved.courses ?? []).map((raw) => parseDocument(raw, raw?.id)).filter(Boolean);
  deletedIds = saved.deletedIds ?? [];
}

/** Réunit ce que contient le compte et ce que contient l'appareil. */
function mergeRemote(docs) {
  progress = mergeProgress(progress, docs.get(PROGRESS_DOC) ?? {});
  const deletedElsewhere = [...docs].filter(([, data]) => data.deleted).map(([id]) => id);
  deletedIds = [...new Set([...deletedIds, ...deletedElsewhere])];

  // Un cours a pu être complété sur le compte : sa version remplace celle de l'appareil.
  const byId = new Map(courses.map((course) => [course.id, course]));
  for (const [id, data] of docs) {
    const course = id !== PROGRESS_DOC && parseDocument(data, id);
    if (course) byId.set(id, course);
  }
  courses = [...byId.values()].filter((course) => !deletedIds.includes(course.id));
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

function receiveDocs(docs, writer) {
  remote = writer;
  syncStatus = 'synced';
  const before = stableJson([progress, courses]);
  mergeRemote(docs);
  uploadMissing(docs);
  if (stableJson([progress, courses]) === before) return;
  saveLocally();
  notify();
}

function setStatus(isOk) {
  syncStatus = isOk ? 'synced' : 'error';
}

function loseRemote() {
  remote = null;
  setStatus(false);
}

const supabaseWriter = createSupabaseWriter({ progressDoc: PROGRESS_DOC, onStatus: setStatus });
let currentSync = null;

async function syncWithSupabase() {
  if (!accountEmail()) {
    remote = null;
    syncStatus = 'local';
    return false;
  }
  try {
    const isKnown = (id) => Boolean(findCourse(id));
    receiveDocs(await pullDocs({ progressDoc: PROGRESS_DOC, isKnown }), supabaseWriter);
    return true;
  } catch {
    if (accountEmail()) setStatus(false);
    else syncStatus = 'local';
    return false;
  }
}

/** Réunit l'appareil et le compte Supabase. @returns {Promise<boolean>} faux sans réseau ou sans compte */
export function syncAccount() {
  currentSync ??= syncWithSupabase().finally(() => (currentSync = null));
  return currentSync;
}

export function initStore() {
  loadLocal();
  if (hasAccounts()) {
    syncAccount();
    globalThis.addEventListener('online', syncAccount);
    document.addEventListener('visibilitychange', () => document.hidden || syncAccount());
    return;
  }
  connectToClaude({
    space: SPACE,
    onDocs: receiveDocs,
    onStatus: setStatus,
    onLost: loseRemote,
  }).catch(loseRemote);
}

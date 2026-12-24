import { mergeProgress } from '../core/progress.js';
import { request } from './account.js';
import { readJson, write } from './local-storage.js';
import { RemoteWriter } from './remote-writer.js';

/**
 * Documents gardés dans Supabase. On lit d'abord la liste des versions, toute petite,
 * puis seulement ce qui a changé : le réseau est lent.
 */
/** Changer le numéro quand un cours gagne un champ : l'app relit alors tous les cours. */
const VERSIONS_KEY = 'studyai-zh-versions-2';

const saveVersions = (versions) => write(VERSIONS_KEY, JSON.stringify(versions));

/** À appeler quand le compte change : les versions connues étaient celles de l'autre. */
export const forgetVersions = () => saveVersions({});

const quoted = (names) => names.map((name) => `"${encodeURIComponent(name)}"`).join(',');

const readDocs = (names) => request(`documents?select=name,data&name=in.(${quoted(names)})`);

/**
 * @param {{ progressDoc: string, isKnown: (name: string) => boolean }} options
 *   isKnown : ce document est-il déjà sur l'appareil ?
 * @returns {Promise<Map<string, object>>} un document inchangé vaut `{ unchanged: true }`
 */
export async function pullDocs({ progressDoc, isKnown }) {
  const rows = await request('documents?select=name,updated_at,deleted');
  const versions = readJson(VERSIONS_KEY) ?? {};
  const isUpToDate = ({ name, updated_at: version }) =>
    name !== progressDoc && isKnown(name) && versions[name] === version;

  const docs = new Map(
    rows.map(({ name, deleted }) => [name, deleted ? { deleted: true } : { unchanged: true }]),
  );
  const changed = rows.filter((row) => !row.deleted && !isUpToDate(row)).map(({ name }) => name);
  if (changed.length) for (const { name, data } of await readDocs(changed)) docs.set(name, data);

  saveVersions(Object.fromEntries(rows.map((row) => [row.name, row.updated_at])));
  return docs;
}

/** Un autre téléphone a pu avancer entre-temps : on réunit avant d'écrire. */
async function mergedWithRemote(name, progress) {
  const [row] = await readDocs([name]);
  return row ? mergeProgress(progress, row.data) : progress;
}

export const createSupabaseWriter = ({ progressDoc, onStatus }) =>
  new RemoteWriter({
    onStatus,
    write: async (name, value) => {
      const data = name === progressDoc ? await mergedWithRemote(name, value) : value;
      const [row] = await request('documents?on_conflict=user_id,name&select=updated_at', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: { name, data, deleted: Boolean(value.deleted) },
      });
      saveVersions({ ...readJson(VERSIONS_KEY), [name]: row.updated_at });
    },
  });

import { useCapability } from './claude.js';
import { RemoteWriter } from './remote-writer.js';

/**
 * Documents gardés sur le compte Claude. Les autres appareils les reçoivent en direct.
 *
 * @param {{ space: string, onDocs: (docs: Map<string, object>, writer: RemoteWriter) => void, onStatus: (ok: boolean) => void, onLost: () => void }} options
 */
export async function connectToClaude({ space, onDocs, onStatus, onLost }) {
  const [db, user] = await Promise.all([useCapability('db'), useCapability('user')]);
  const userId = db && (await user?.id());
  if (!userId) return;

  const path = `data/users/${userId}/spaces/${space}`;
  const writer = new RemoteWriter({
    write: (name, value) => db.doc(`${path}/${name}`).set(value),
    onStatus,
  });

  db.collection(path).onSnapshot((snapshot) => {
    // Une copie en cache peut être périmée : écrire par-dessus effacerait du travail.
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    onDocs(new Map(snapshot.docs.map((doc) => [doc.id, doc.data()])), writer);
  }, onLost);
}

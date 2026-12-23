import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stableJson } from '../js/core/stable-json.js';
import { RemoteWriter } from '../js/services/remote-writer.js';

test('n’écrit qu’une fois à la fois et garde la dernière version', async () => {
  const written = [];
  let running = 0;
  const writer = new RemoteWriter({
    onStatus: () => {},
    write: async (_name, value) => {
      assert.equal(++running, 1);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
      written.push(value.n);
    },
  });
  const first = writer.save('a', { n: 1 });
  writer.save('a', { n: 2 });
  writer.save('a', { n: 3 });
  await first;
  assert.deepEqual(written, [1, 3]);
});

test('réessaie après une coupure', async () => {
  const statuses = [];
  let isOffline = true;
  const written = [];
  const writer = new RemoteWriter({
    retryDelay: 5,
    onStatus: (ok) => statuses.push(ok),
    write: async (name) => {
      if (isOffline) throw new Error('hors ligne');
      written.push(name);
    },
  });
  await writer.save('a', {});
  isOffline = false;
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(statuses, [false, true]);
  assert.deepEqual(written, ['a']);
});

test('compare deux objets sans tenir compte de l’ordre des clés', () => {
  assert.equal(stableJson({ a: 1, b: { c: 2, d: 3 } }), stableJson({ b: { d: 3, c: 2 }, a: 1 }));
  assert.notEqual(stableJson({ a: 1 }), stableJson({ a: 2 }));
});

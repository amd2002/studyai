import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  authorization,
  createSigningKey,
  publicKeyOf,
} from '../supabase/functions/reminders/web-push.js';

const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' };

test('la signature d’un rappel est vérifiable avec la clé publique donnée au téléphone', async () => {
  const signingKey = await createSigningKey();
  const now = Date.UTC(2026, 11, 25);
  const header = await authorization('https://web.push.apple.com/abc', signingKey, now);
  const [, token, publicKey] = header.match(/^vapid t=(\S+), k=(\S+)$/);
  assert.equal(publicKey, publicKeyOf(signingKey));

  const raw = Buffer.from(publicKey, 'base64url');
  assert.equal(raw.length, 65);
  const key = await crypto.subtle.importKey('raw', raw, ALGORITHM, false, ['verify']);
  const [head, claims, signature] = token.split('.');
  const isValid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    Buffer.from(signature, 'base64url'),
    Buffer.from(`${head}.${claims}`),
  );
  assert.ok(isValid);

  const { aud, exp } = JSON.parse(Buffer.from(claims, 'base64url'));
  assert.equal(aud, 'https://web.push.apple.com');
  assert.ok(exp * 1000 > now && exp * 1000 <= now + 24 * 60 * 60 * 1000);
});

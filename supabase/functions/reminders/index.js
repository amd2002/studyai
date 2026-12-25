/* global Deno */
import { createSigningKey, publicKeyOf, sendPush } from './web-push.js';

/**
 * Rappels de StudyAI.
 * GET : clé publique, dont le téléphone a besoin pour s'inscrire.
 * POST : envoie un rappel à tous les téléphones inscrits. Réservé à la base, qui connaît le jeton.
 */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type',
};
const GONE = [404, 410];

async function database(path, options = {}) {
  const { default: apikey } = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS'));
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/${path}`, {
    ...options,
    headers: { apikey, 'Content-Type': 'application/json', ...options.headers },
  });
  if (!response.ok) throw new Error(`Base : ${response.status} ${await response.text()}`);
  return response.status === 204 ? null : response.json();
}

async function readSecrets() {
  const [secrets] = await database('reminder_secrets?select=token,signing_key');
  if (secrets.signing_key) return secrets;
  // Première fois. Le filtre évite d'écraser la clé si deux demandes arrivent ensemble.
  await database('reminder_secrets?signing_key=is.null', {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ signing_key: await createSigningKey() }),
  });
  return readSecrets();
}

async function remind(endpoint, signingKey) {
  const status = await sendPush(endpoint, signingKey);
  if (GONE.includes(status)) {
    await database(`reminders?endpoint=eq.${encodeURIComponent(endpoint)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    });
  }
  return status;
}

async function sendAll({ signing_key: signingKey }) {
  const phones = await database('reminders?select=endpoint');
  const results = await Promise.allSettled(
    phones.map(({ endpoint }) => remind(endpoint, signingKey)),
  );
  return results.map(({ value, reason }) => value ?? String(reason));
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const secrets = await readSecrets();
  if (request.method === 'GET') {
    return Response.json({ publicKey: publicKeyOf(secrets.signing_key) }, { headers: CORS });
  }
  if (request.headers.get('x-reminder-token') !== secrets.token) {
    return new Response('Interdit', { status: 403 });
  }
  return Response.json({ statuses: await sendAll(secrets) });
});

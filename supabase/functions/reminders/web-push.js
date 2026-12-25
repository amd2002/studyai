/**
 * Envoi d'une notification sans contenu : le texte est dans l'app (`sw.js`), donc rien à chiffrer.
 * Le service d'Apple ou de Google demande seulement une signature (VAPID, RFC 8292).
 */
const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' };
const SITE = 'https://amd2002.github.io/studyai/';
const TOKEN_LIFE_S = 12 * 60 * 60;
/** Un rappel en retard de plus d'une heure ne sert plus à rien. */
const KEEP_FOR_S = 60 * 60;

const base64Url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const encodeJson = (value) => base64Url(new TextEncoder().encode(JSON.stringify(value)));

/** @returns {Promise<JsonWebKey>} clé privée, à garder sur le serveur */
export async function createSigningKey() {
  const { privateKey } = await crypto.subtle.generateKey(ALGORITHM, true, ['sign', 'verify']);
  return crypto.subtle.exportKey('jwk', privateKey);
}

/** La partie publique, au format attendu par le téléphone : 0x04, x, y. */
export function publicKeyOf({ x, y }) {
  const decode = (text) => atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = [...`\x04${decode(x)}${decode(y)}`].map((char) => char.charCodeAt(0));
  return base64Url(new Uint8Array(bytes));
}

export async function authorization(endpoint, signingKey, now = Date.now()) {
  const claims = {
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + TOKEN_LIFE_S,
    sub: SITE,
  };
  const content = `${encodeJson({ typ: 'JWT', alg: 'ES256' })}.${encodeJson(claims)}`;
  const key = await crypto.subtle.importKey('jwk', signingKey, ALGORITHM, false, ['sign']);
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(content),
  );
  return `vapid t=${content}.${base64Url(signature)}, k=${publicKeyOf(signingKey)}`;
}

/** @returns {Promise<number>} statut du service ; 404 ou 410 : ce téléphone n'en veut plus */
export async function sendPush(endpoint, signingKey) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: await authorization(endpoint, signingKey),
      TTL: String(KEEP_FOR_S),
      Urgency: 'normal',
      Topic: 'rappel',
    },
  });
  if (!response.ok) console.error('Rappel refusé', response.status, await response.text());
  return response.status;
}

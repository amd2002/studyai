import { readJson, write } from './local-storage.js';

/**
 * Compte Supabase de l'élève, pour l'app installée. Dans Claude, c'est le compte Claude qui sert.
 * L'adresse et la clé `publishable` sont faites pour être publiques : la base ne donne à chaque
 * compte que ses propres documents. Pas d'inscription ici : le compte se crée dans Supabase.
 */
const URL = 'https://czslrctvatojlsxmydfq.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_14j4LHFtW2vgMwvwCiws6A_CsqHZahd';
const KEY = 'studyai-zh-account';
const TIMEOUT_MS = 20_000;
/** Renouvelle le jeton un peu avant sa fin, pour ne pas l'utiliser périmé. */
const MARGIN_MS = 60_000;

/** @type {{ email: string, accessToken: string, refreshToken: string, expiresAt: number } | null} */
let session = readJson(KEY);
let renewal = null;

export const hasAccounts = () => !globalThis.claude;
export const accountEmail = () => session?.email ?? null;

function keepSession(next) {
  session = next;
  write(KEY, JSON.stringify(next));
}

/** L'erreur porte `status` : absent, c'est le réseau qui manque. */
async function send(path, { token, headers, body, ...options }) {
  const response = await fetch(`${URL}${path}`, {
    ...options,
    headers: {
      apikey: PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw Object.assign(new Error(`Supabase a répondu ${response.status}`), {
      status: response.status,
    });
  }
  // Une suppression répond parfois sans contenu.
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function requestSession(grant, body) {
  const answer = await send(`/auth/v1/token?grant_type=${grant}`, { method: 'POST', body });
  keepSession({
    email: answer.user.email,
    accessToken: answer.access_token,
    refreshToken: answer.refresh_token,
    expiresAt: Date.now() + answer.expires_in * 1000,
  });
}

export const signIn = (email, password) => requestSession('password', { email, password });

/** Déconnecte cet appareil. Ce qui y est enregistré reste. */
export function signOut() {
  const token = session?.accessToken;
  keepSession(null);
  if (token) send('/auth/v1/logout?scope=local', { method: 'POST', token }).catch(() => {});
}

/** Un jeton de renouvellement ne sert qu'une fois : une seule demande à la fois. */
function renew() {
  renewal ??= requestSession('refresh_token', { refresh_token: session.refreshToken })
    .catch((error) => {
      // Refusé, et pas seulement coupé : il faudra se reconnecter.
      if (error.status >= 400 && error.status < 500 && error.status !== 429) keepSession(null);
      throw error;
    })
    .finally(() => (renewal = null));
  return renewal;
}

/** Appel à la base, au nom de l'élève connecté. */
export async function request(path, options = {}) {
  if (!session) throw new Error('Aucun compte connecté');
  if (Date.now() > session.expiresAt - MARGIN_MS) await renew();
  return send(`/rest/v1/${path}`, { ...options, token: session.accessToken });
}

/** Appel public à une fonction du serveur, sans compte. */
export const callFunction = (name) => send(`/functions/v1/${name}`, { method: 'GET' });

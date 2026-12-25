import { accountEmail, callFunction, request } from './account.js';

/**
 * Rappels de l'app installée : la notification vient de StudyAI, donc la toucher ouvre StudyAI.
 * Sur iPhone, ils n'existent que si l'app est sur l'écran d'accueil.
 */
let subscription = null;

const isSupported = () =>
  !globalThis.claude && 'serviceWorker' in navigator && 'PushManager' in globalThis;

/** @returns {'hidden' | 'blocked' | 'on' | 'off'} */
export function remindersStatus() {
  if (!isSupported() || !accountEmail()) return 'hidden';
  if (Notification.permission === 'denied') return 'blocked';
  return subscription ? 'on' : 'off';
}

async function pushManager() {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager;
}

/** À l'ouverture : retrouve l'inscription déjà faite sur ce téléphone. */
export async function initReminders() {
  if (!isSupported()) return;
  subscription = await (await pushManager()).getSubscription();
}

const savePhone = ({ endpoint }) =>
  request('reminders?on_conflict=endpoint', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: { endpoint },
  });

/** À appeler pendant un appui : l'iPhone refuse sinon de demander l'autorisation. */
export async function turnOnReminders() {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  const { publicKey } = await callFunction('reminders');
  const created = await (
    await pushManager()
  ).subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  try {
    await savePhone(created);
  } catch (error) {
    await created.unsubscribe();
    throw error;
  }
  subscription = created;
  return true;
}

/** Sans prévenir la base : le premier envoi refusé effacera l'adresse. */
export async function forgetReminders() {
  const old = subscription;
  subscription = null;
  await old?.unsubscribe();
}

/** Sans réseau, l'adresse reste dans la base : le premier envoi refusé l'effacera. */
export async function turnOffReminders() {
  const address = encodeURIComponent(subscription.endpoint);
  await forgetReminders();
  await request(`reminders?endpoint=eq.${address}`, { method: 'DELETE' }).catch(() => {});
}

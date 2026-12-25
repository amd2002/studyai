import { remindersStatus, turnOffReminders, turnOnReminders } from '../services/reminders.js';
import { html } from './html.js';
import { toast } from './toast.js';

/** Les rappels, dans l'onglet Profil. Les heures sont dans `supabase/migrations/`. */
const HOURS = '8 h 46, 12 h 46, 16 h 46, 19 h 46 et 21 h 46 (heure de Chine)';

const CONTENT = {
  off: html`<p>Reçois une notification 5 fois par jour. La toucher ouvre StudyAI.</p>
    <button class="button-primary" data-action="reminders">Activer les rappels</button>`,
  on: html`<p>Activés : ${HOURS}.</p>
    <button class="button-outline is-wide" data-action="reminders">Couper les rappels</button>`,
  blocked: html`<p>
    Les notifications sont bloquées. Ouvre Réglages, Notifications, StudyAI, puis autorise-les.
  </p>`,
};

export function remindersSection() {
  const status = remindersStatus();
  if (status === 'hidden') return null;
  return html`<h2 class="section-title">Rappels</h2>
    ${CONTENT[status]}`;
}

let isBusy = false;

export async function switchReminders() {
  if (isBusy) return;
  isBusy = true;
  try {
    if (remindersStatus() === 'on') {
      await turnOffReminders();
      toast('Rappels coupés.');
    } else {
      toast((await turnOnReminders()) ? 'Rappels activés.' : 'Rappels non autorisés.');
    }
  } catch {
    toast('Pas de réponse. Vérifie ton réseau, puis réessaie.');
  } finally {
    isBusy = false;
  }
}

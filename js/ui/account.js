import { accountEmail, hasAccounts, signIn, signOut } from '../services/account.js';
import { forgetReminders } from '../services/reminders.js';
import { forgetVersions } from '../services/supabase-remote.js';
import { syncAccount } from '../services/store.js';
import { html } from './html.js';
import { hideOverlay, setPrimary, showScreen } from './overlay.js';
import { toast } from './toast.js';

/** Le compte, dans l'onglet Profil : il garde la progression hors du téléphone. */

export function accountSection() {
  if (!hasAccounts()) return null;
  const email = accountEmail();
  return html`<h2 class="section-title">Sauvegarde</h2>
    ${
      email
        ? html`<p>Connecté : ${email}</p>
            <button class="button-outline is-wide" data-action="sign-out">Se déconnecter</button>`
        : html`<p>Connecte-toi pour garder ta progression, même si tu changes de téléphone.</p>
            <button class="button-primary" data-action="sign-in">Se connecter</button>`
    }`;
}

const explain = ({ status }) => {
  if (status === 400) return 'E-mail ou mot de passe incorrect.';
  if (status === 429) return 'Trop d’essais. Attends quelques minutes.';
  return 'Pas de réponse. Vérifie ton réseau, puis réessaie.';
};

export function openSignIn({ onClose }) {
  const close = () => {
    hideOverlay();
    onClose();
  };
  const root = showScreen({
    content: html`<form class="course-form">
      <p class="prompt">Se connecter</p>
      <label for="account-email">E-mail</label>
      <input id="account-email" type="email" autocomplete="username" autocapitalize="none" />
      <label for="account-password">Mot de passe</label>
      <input id="account-password" type="password" autocomplete="current-password" />
      <p class="status" role="status"></p>
      <button type="submit" hidden></button>
    </form>`,
    action: 'Se connecter',
    onPrimary: submit,
    onClose: close,
  });
  const email = root.querySelector('#account-email');
  const password = root.querySelector('#account-password');
  const status = root.querySelector('.status');
  let isBusy = false;

  const updateAction = () =>
    setPrimary({ enabled: !isBusy && Boolean(email.value.trim() && password.value) });

  async function submit() {
    if (isBusy || !email.value.trim() || !password.value) return;
    isBusy = true;
    updateAction();
    status.textContent = 'Connexion…';
    try {
      await signIn(email.value.trim(), password.value);
      forgetVersions();
      status.textContent = 'Je récupère ta progression…';
      const isSynced = await syncAccount();
      toast(isSynced ? 'Connecté. Tout est sauvegardé.' : 'Connecté. La sauvegarde suivra.');
      if (root.isConnected) close();
    } catch (error) {
      isBusy = false;
      status.textContent = explain(error);
      if (root.isConnected) updateAction();
    }
  }

  root.addEventListener('input', updateAction);
  root.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  updateAction();
}

export function leaveAccount() {
  forgetReminders().catch(() => {});
  signOut();
  forgetVersions();
  toast('Déconnecté. Ta progression reste sur ce téléphone.');
}

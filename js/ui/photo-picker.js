import { html } from './html.js';

/** Appareil photo ou galerie, avec aperçu des photos choisies. */
export const photoPicker = (maximum) =>
  html`<div class="photo-buttons">
      <label class="button-primary"
        >Prendre une photo
        <input type="file" id="photo-camera" accept="image/*" capture="environment" />
      </label>
      <label class="button-outline"
        >Choisir dans la galerie
        <input type="file" id="photo-gallery" accept="image/*" multiple />
      </label>
    </div>
    <div class="photo-list" aria-live="polite"></div>
    <p class="note">Jusqu’à ${maximum} photos pour une leçon.</p>`;

/** @returns {{ getPhotos: () => File[], release: () => void }} */
export function mountPhotoPicker(root, { maximum, onChange }) {
  const list = root.querySelector('.photo-list');
  let photos = [];

  const release = () => photos.forEach((photo) => URL.revokeObjectURL(photo.url));

  const update = () => {
    list.innerHTML = String(
      html`${photos.map(
        (photo, i) =>
          html`<div class="photo">
            <img src="${photo.url}" alt="Photo ${i + 1}" />
            <button data-remove-photo="${i}" aria-label="Retirer la photo ${i + 1}">×</button>
          </div>`,
      )}`,
    );
    onChange();
  };

  const add = (event) => {
    const added = [...event.target.files].map((file) => ({ file, url: URL.createObjectURL(file) }));
    photos = [...photos, ...added];
    photos.splice(maximum).forEach((photo) => URL.revokeObjectURL(photo.url));
    // Sans cela, reprendre la même photo ne déclencherait rien.
    event.target.value = '';
    update();
  };

  root.querySelector('#photo-camera').addEventListener('change', add);
  root.querySelector('#photo-gallery').addEventListener('change', add);
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-photo]');
    if (!button) return;
    const [removed] = photos.splice(Number(button.dataset.removePhoto), 1);
    URL.revokeObjectURL(removed.url);
    update();
  });

  return { getPhotos: () => photos.map((photo) => photo.file), release };
}

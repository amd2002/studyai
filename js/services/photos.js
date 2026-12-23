/** Prépare une photo pour l'envoi : plus légère, et en JPEG quel que soit le format du téléphone. */
const MAX_SIDE = 2000;
const QUALITY = 0.85;

export async function preparePhoto(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
    return blob ?? file;
  } catch {
    // Format que le navigateur ne sait pas lire : Claude dira s'il l'accepte.
    return file;
  }
}

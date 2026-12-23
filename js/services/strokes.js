/**
 * Tracés des caractères, répartis en 64 fichiers (~150 Ko) pour ne charger que l'utile.
 * Un caractère est rangé dans le fichier « code Unicode modulo 64 ».
 */
const FILE_COUNT = 64;
const files = new Map();

async function download(number) {
  const response = await fetch(`strokes/${number}.json`);
  if (!response.ok) throw new Error(`Tracés indisponibles (${response.status})`);
  return response.json();
}

function loadFile(number) {
  if (!files.has(number)) {
    // La connexion coupe souvent sur téléphone : un second essai suffit en général.
    const request = download(number).catch(() => download(number));
    // Un échec ne reste pas en mémoire : on pourra réessayer.
    request.catch(() => files.delete(number));
    files.set(number, request);
  }
  return files.get(number);
}

/** Charge à l'avance les tracés d'une leçon ; un échec sera traité au moment d'écrire. */
export function preloadStrokes(chars) {
  for (const char of new Set(chars)) loadStrokes(char).catch(() => {});
}

export async function loadStrokes(char) {
  const strokes = (await loadFile(char.codePointAt(0) % FILE_COUNT))[char];
  if (!strokes) throw new Error(`Pas de tracé pour ${char}`);
  return strokes;
}

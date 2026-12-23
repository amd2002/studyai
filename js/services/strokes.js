/**
 * Tracés des caractères, répartis en 64 fichiers (~150 Ko) pour ne charger que l'utile.
 * Un caractère est rangé dans le fichier « code Unicode modulo 64 ».
 */
const FILE_COUNT = 64;
const files = new Map();

function loadFile(number) {
  if (!files.has(number)) {
    const request = fetch(`strokes/${number}.json`).then((response) => {
      if (!response.ok) throw new Error(`Tracés indisponibles (${response.status})`);
      return response.json();
    });
    // Un échec ne reste pas en mémoire : on pourra réessayer.
    request.catch(() => files.delete(number));
    files.set(number, request);
  }
  return files.get(number);
}

export async function loadStrokes(char) {
  const strokes = (await loadFile(char.codePointAt(0) % FILE_COUNT))[char];
  if (!strokes) throw new Error(`Pas de tracé pour ${char}`);
  return strokes;
}

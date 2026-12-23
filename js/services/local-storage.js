/** localStorage peut être absent, plein ou bloqué : l'app doit marcher quand même. */
export function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Rien à faire : la copie du compte reste la référence.
  }
}

export function readJson(key) {
  try {
    return JSON.parse(read(key) ?? 'null');
  } catch {
    return null;
  }
}

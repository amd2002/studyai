/**
 * Lit le JSON d'une réponse copiée à la main : texte autour, bloc de code
 * et virgules en trop sont tolérés.
 * @returns {unknown} null si rien n'est lisible
 */
export function parseLooseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  const json = text.slice(start, end + 1);
  for (const candidate of [json, json.replace(/,\s*([}\]])/g, '$1')]) {
    try {
      return JSON.parse(candidate);
    } catch {
      // On essaie la version réparée.
    }
  }
  return null;
}

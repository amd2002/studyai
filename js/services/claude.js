/**
 * Accès aux fonctions que Claude offre à la page (base de données, IA, voix).
 * Hors de Claude, tout vaut null et l'app continue sans.
 */
export async function useCapability(name) {
  try {
    return (await globalThis.claude?.use?.(name)) ?? null;
  } catch {
    return null;
  }
}

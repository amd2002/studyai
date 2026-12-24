/** Lit des mots et des phrases venus de l'extérieur : rien n'est supposé correct. */

export const text = (value) => (typeof value === 'string' ? value.trim() : '');

/** Accepte aussi [zh, py, fr], le format des premières sauvegardes. */
export function toEntry(value) {
  const [zh, py, fr] = Array.isArray(value) ? value : [value?.zh, value?.py, value?.fr];
  return { zh: text(zh), py: text(py), fr: text(fr) };
}

export function toSentence(value) {
  const note = text(value?.note);
  const also = (Array.isArray(value?.also) ? value.also : []).map(text).filter(Boolean);
  return { ...toEntry(value), ...(note && { note }), ...(also.length && { also }) };
}

export const toEntries = (values, convert = toEntry) =>
  (Array.isArray(values) ? values : [])
    .map(convert)
    .filter((entry) => entry.zh && entry.py && entry.fr);

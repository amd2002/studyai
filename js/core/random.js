/** Mélange de Fisher-Yates, sans modifier la liste reçue. */
export function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Tire `count` éléments ; ne répète un élément que si la liste est épuisée. */
export function draw(list, count) {
  if (!list.length) return [];
  const result = [];
  while (result.length < count) result.push(...shuffle(list));
  return result.slice(0, count);
}

export function uniqueBy(list, keyOf) {
  const seen = new Set();
  return list.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

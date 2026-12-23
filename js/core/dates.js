/** Jour local au format AAAA-MM-JJ (jamais UTC : à Guangzhou, minuit UTC tombe à 8 h). */
export function dayKey(offset = 0, now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

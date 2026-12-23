import { streak } from '../core/progress.js';

export const streakUnit = (count) => (count > 1 ? 'jours de suite' : 'jour de suite');

export function streakLabel(progress) {
  const count = streak(progress);
  return `${count} ${streakUnit(count)}`;
}

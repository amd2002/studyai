import { findSubject } from '../core/subjects.js';
import { read, write } from './local-storage.js';

/** La matière affichée dans le parcours, gardée d'une ouverture à l'autre. */
const KEY = 'studyai-zh-subject';

let selected = findSubject(read(KEY));

export const getSelectedSubject = () => selected;

export function selectSubject(id) {
  selected = findSubject(id);
  write(KEY, selected.id);
}

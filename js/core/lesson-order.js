/**
 * Range les leçons par numéro, quel que soit le jour où elles ont été ajoutées.
 * Le numéro vient de l'`id` : `boya-10` est la leçon 10, `boya-10-lecture` son texte de lecture.
 */
const NUMBERED = /^([a-z]+)-(\d{1,3})(?:-|$)/;

/** @returns {number | null} null pour un cours qui n'est pas une leçon d'un livre */
export function lessonNumber({ id, subject }) {
  const [, book, number] = id.match(NUMBERED) ?? [];
  return book === subject ? Number(number) : null;
}

/** Les cours sans numéro viennent après, dans l'ordre où ils ont été ajoutés. */
export const sortLessons = (courses) =>
  courses.toSorted((a, b) => {
    const [first, second] = [lessonNumber(a) ?? Infinity, lessonNumber(b) ?? Infinity];
    if (first !== second) return first - second;
    return first === Infinity ? 0 : a.id.length - b.id.length;
  });

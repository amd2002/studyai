/**
 * Compare l'ordre de deux listes de mots.
 * @param {string[]} given
 * @param {string[]} expected
 * @returns {Set<number>} positions, dans `given`, des mots en trop ou mal placés
 */
export function misplacedWords(given, expected) {
  // common[i][j] : longueur de la plus longue suite commune à given[i..] et expected[j..].
  const common = Array.from({ length: given.length + 1 }, () =>
    new Array(expected.length + 1).fill(0),
  );
  for (let i = given.length - 1; i >= 0; i--) {
    for (let j = expected.length - 1; j >= 0; j--) {
      common[i][j] =
        given[i] === expected[j]
          ? common[i + 1][j + 1] + 1
          : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }

  const misplaced = new Set(given.keys());
  let i = 0;
  let j = 0;
  while (i < given.length && j < expected.length) {
    if (given[i] === expected[j]) {
      misplaced.delete(i++);
      j++;
    } else if (common[i + 1][j] >= common[i][j + 1]) i++;
    else j++;
  }
  return misplaced;
}

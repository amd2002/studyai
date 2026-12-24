/**
 * Les matières de la classe, une par livre. L'ordre est celui des boutons du parcours.
 * Les `id` sont enregistrés dans les cours : ne pas les changer.
 *
 * @typedef {import('./course.js').Entry} Entry
 * @typedef {{ id: string, theme: string, name: Entry, book: Entry }} Subject
 */

/** @type {Subject[]} */
export const SUBJECTS = [
  {
    id: 'boya',
    theme: 'red',
    name: { zh: '读写', py: 'dúxiě', fr: 'Lire, écrire' },
    book: {
      zh: '博雅汉语 · 初级起步篇 II',
      py: 'Bóyǎ Hànyǔ · chūjí qǐbù piān II',
      fr: 'Chinois Boya, débutant, volume 2',
    },
  },
  {
    id: 'speaking',
    theme: 'blue',
    name: { zh: '口语', py: 'kǒuyǔ', fr: 'Oral' },
    book: {
      zh: '汉语口语速成 · 基础篇（上）',
      py: 'Hànyǔ kǒuyǔ sùchéng · jīchǔ piān (shàng)',
      fr: 'Chinois oral accéléré, niveau de base, volume 1',
    },
  },
  {
    id: 'reading',
    theme: 'ochre',
    name: { zh: '阅读', py: 'yuèdú', fr: 'Lecture' },
    book: {
      zh: '新编初级汉语阅读教程 I',
      py: 'Xīnbiān chūjí Hànyǔ yuèdú jiàochéng I',
      fr: 'Nouveau manuel de lecture, débutant, volume 1',
    },
  },
  {
    id: 'listening',
    theme: 'teal',
    name: { zh: '听力', py: 'tīnglì', fr: 'Écoute' },
    book: {
      zh: '汉语听力速成 · 基础篇',
      py: 'Hànyǔ tīnglì sùchéng · jīchǔ piān',
      fr: 'Écoute du chinois accélérée, niveau de base',
    },
  },
];

/** Le livre à maîtriser à fond : la séance du jour porte sur lui. */
export const MAIN_SUBJECT = 'boya';

/** Un cours ancien ou mal rempli n'a pas de matière connue : il va dans la première. */
export const findSubject = (id) => SUBJECTS.find((subject) => subject.id === id) ?? SUBJECTS[0];

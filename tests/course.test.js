import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCourse } from '../js/core/course.js';
import { parseLooseJson } from '../js/core/loose-json.js';
import { SAMPLE_COURSES } from './fixtures/courses.js';

const [seed] = SAMPLE_COURSES;

test('un cours valide ressort identique', () => {
  assert.deepEqual(parseCourse(seed, seed.id), seed);
});

test('lit encore les cours enregistrés dans l’ancien format', () => {
  const toArray = ({ zh, py, fr }) => [zh, py, fr];
  const old = {
    title: seed.title.zh,
    title_py: seed.title.py,
    title_fr: seed.title.fr,
    sentences: seed.sentences.map(toArray),
    words: seed.words.map(toArray),
    grammar: seed.grammar.map((g) => ({
      pattern: g.pattern,
      py: g.py,
      fr: g.fr,
      k: g.keyword,
      s: g.sentence,
    })),
  };
  assert.deepEqual(parseCourse(old, seed.id), seed);
});

test('retire les mots absents du texte et répare la grammaire', () => {
  const course = parseCourse(
    {
      ...seed,
      words: [...seed.words, { zh: '大象', py: 'dàxiàng', fr: 'éléphant' }],
      grammar: [
        { ...seed.grammar[0], sentence: 999 },
        { pattern: 'x', fr: 'y', keyword: '大象' },
      ],
    },
    'c1',
  );
  assert.ok(!course.words.some((word) => word.zh === '大象'));
  assert.equal(course.grammar.length, 1);
  assert.ok(course.sentences[course.grammar[0].sentence].zh.includes(seed.grammar[0].keyword));
});

test('refuse un contenu inutilisable', () => {
  for (const raw of [null, 'texte', {}, { ...seed, sentences: [] }, { ...seed, words: 'non' }]) {
    assert.equal(parseCourse(raw, 'c1'), null);
  }
});

test('lit une réponse copiée avec du texte autour', () => {
  assert.deepEqual(parseLooseJson('Voici :\n```json\n{"a":[1,2,],}\n```\nBon courage !'), {
    a: [1, 2],
  });
  assert.equal(parseLooseJson('pas de json'), null);
});

test('garde la matière du cours, ou prend la première si elle est inconnue', () => {
  const [sample] = SAMPLE_COURSES;
  const subjectOf = (subject) => parseCourse({ ...sample, subject }, 'c1').subject;
  assert.equal(subjectOf('listening'), 'listening');
  assert.equal(subjectOf('inconnue'), 'boya');
  assert.equal(subjectOf(undefined), 'boya');
});

test('une leçon entière du livre passe sans être coupée', () => {
  const NUMBERS = '一二三四五六七八';
  const words = [...NUMBERS].flatMap((a) =>
    [...'甲乙丙丁戊'].map((b) => ({ zh: a + b, py: 'yī jiǎ', fr: `sens ${a}${b}` })),
  );
  const sentences = words.map(({ zh }) => ({
    zh: `${zh}好。`,
    py: 'Yī jiǎ hǎo.',
    fr: `phrase ${zh}`,
  }));
  const course = parseCourse({ ...seed, sentences, words, grammar: [] }, 'c1');
  assert.deepEqual([course.words.length, course.sentences.length], [40, 40]);
});

test('les exemples de grammaire sont gardés, sans ceux qui sont incomplets', () => {
  const complete = { zh: '我们走吧。', py: 'Wǒmen zǒu ba.', fr: 'Allons-y.' };
  const [point] = seed.grammar;
  const withExamples = (examples) =>
    parseCourse({ ...seed, grammar: [{ ...point, examples }] }, 'c1').grammar[0].examples;
  assert.deepEqual(withExamples([complete, { zh: '走' }, null]), [complete]);
  assert.equal(withExamples('rien'), undefined);
});

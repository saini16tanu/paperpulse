/**
 * Tests for scoring and backtesting. Run with: npm test
 * Uses a tiny fake syllabus so the numbers are easy to check by hand.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreTopics, backtest, buildGuide } from '../services/predictor.js';

const syllabus = {
  topicsById: {
    a: { id: 'a', name: 'Topic A', unit: 1 },
    b: { id: 'b', name: 'Topic B', unit: 1 },
    c: { id: 'c', name: 'Topic C', unit: 2 },
    d: { id: 'd', name: 'Topic D', unit: 2 },
  },
};

// Helper: a paper where each topic gets one 10-mark question.
const paper = (year, topics) => ({ year, questions: topics.map((t) => ({ text: `Q on ${t}`, marks: 10, unit: 1, topics: [t] })) });

const papers = [paper(2021, ['a', 'b']), paper(2022, ['a', 'c']), paper(2023, ['a', 'b'])];

test('topic that appears every year ranks first', () => {
  const { ranked, k } = scoreTopics(papers, syllabus);
  assert.equal(ranked[0].id, 'a');
  assert.equal(k, 1); // default K = half of 2 topics per paper
});

test('backtest uses only earlier years', () => {
  const r = backtest(papers, syllabus, 2023, { k: 2 });
  assert.deepEqual(r.trainingYears, [2021, 2022]);
  // From 2021-22: a (2 years) is first; b and c both 1 year, c is more recent -> c second.
  assert.deepEqual(r.predicted.map((t) => t.id), ['a', 'c']);
  // 2023 had a and b -> a matched, c wrong, b missed
  assert.deepEqual(r.matched.map((t) => t.id), ['a']);
  assert.deepEqual(r.wrong.map((t) => t.id), ['c']);
  assert.deepEqual(r.missed.map((t) => t.id), ['b']);
  assert.equal(r.precision, 50);
  assert.equal(r.recall, 50);
  assert.equal(r.baselinePrecision, 50); // 2 real topics out of 4 syllabus topics
});

test('backtest refuses the first year', () => {
  assert.throws(() => backtest(papers, syllabus, 2021), /no papers before/);
});

test('guide gives reasons and lists never-asked topics', () => {
  const g = buildGuide(papers, syllabus);
  assert.equal(g.nextYear, 2024);
  assert.equal(g.topics[0].reason.startsWith('Appeared in 3 of 3 years (every year)'), true);
  assert.deepEqual(g.neverAsked.map((t) => t.id), ['d']);
});

test('marks are split between topics of one question', () => {
  const p = [{ year: 2021, questions: [{ text: 'x', marks: 10, unit: 1, topics: ['a', 'b'] }] }];
  const { ranked } = scoreTopics(p, syllabus);
  assert.equal(ranked.find((t) => t.id === 'a').marks, 5);
});

test('k is kept inside a safe range', () => {
  assert.equal(scoreTopics(papers, syllabus, { k: 99 }).k, 3); // only 3 topics were ever asked
  assert.equal(scoreTopics(papers, syllabus, { k: 0 }).k, 1);
});

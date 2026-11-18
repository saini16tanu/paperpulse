/**
 * Important-topic scoring, backtesting and the next-year guide.
 *
 * SCORE (0 to 1) for each topic, using only the papers we are allowed to see:
 *   50%  frequency  = years the topic appeared / total years
 *   30%  recency    = same idea, but recent years count more
 *                     (oldest year weight 1, next 2, next 3, ...)
 *   20%  marks      = topic marks / marks of the biggest topic
 *
 * HOW MANY topics we call "important" (K):
 *   K = half of the average number of different topics in one paper.
 *   A paper often touches 20+ topics. A short, focused list is more useful
 *   to a student, and it is a harder, more honest test of the scoring.
 *   The user can change K on the Backtest page.
 *
 * BACKTEST for year Y:
 *   1. Use only papers BEFORE year Y.
 *   2. Pick the top K topics.
 *   3. Compare with the topics that really came in year Y.
 *   Precision = correct predictions / all predictions
 *   Recall    = correct predictions / all real topics
 */
import { buildStats } from './analysis.js';

const WEIGHTS = { frequency: 0.5, recency: 0.3, marks: 0.2 };

/** Score every topic that appeared in the given papers. Highest score first. */
export function scoreTopics(papers, syllabus, options = {}) {
  const stats = buildStats(papers, syllabus);
  const { years, topics } = stats;
  if (!years.length) return { ...stats, ranked: [], k: 0 };

  // Recency weights: oldest year = 1, then 2, 3 ... newest = years.length
  const yearWeight = Object.fromEntries(years.map((y, i) => [y, i + 1]));
  const totalWeight = years.reduce((sum, y) => sum + yearWeight[y], 0);
  const maxMarks = Math.max(1, ...topics.map((t) => t.marks));

  const ranked = topics
    .map((t) => {
      const frequency = t.yearCount / years.length;
      const recency = t.years.reduce((sum, y) => sum + yearWeight[y], 0) / totalWeight;
      const marks = t.marks / maxMarks;
      const score = WEIGHTS.frequency * frequency + WEIGHTS.recency * recency + WEIGHTS.marks * marks;
      return { ...t, score: Math.round(score * 1000) / 1000, parts: { frequency, recency, marks } };
    })
    // Highest score first. On a tie, more marks first, then by name, so the order is always the same.
    .sort((a, b) => b.score - a.score || b.marks - a.marks || a.name.localeCompare(b.name));

  // Default K = half of the average number of different topics per paper (year)
  const perYear = years.map((y) => stats.topicsByYear[y].size);
  const avgTopics = perYear.reduce((a, b) => a + b, 0) / years.length;
  const k = clampK(options.k ?? Math.round(avgTopics / 2), ranked.length);

  return { ...stats, ranked, k, avgTopics: Math.round(avgTopics * 10) / 10 };
}

/** Keep K between 1 and the number of topics we can rank. */
function clampK(k, max) {
  const n = Math.round(Number(k));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(n, Math.max(1, max)));
}

const pct = (n) => Math.round(n * 1000) / 10; // 0.8333 -> 83.3

/**
 * Backtest one target year.
 * Throws a plain Error with a clear message if backtesting is not possible.
 */
export function backtest(papers, syllabus, targetYear, options = {}) {
  const target = Number(targetYear);
  const trainPapers = papers.filter((p) => p.year < target);
  const testPapers = papers.filter((p) => p.year === target);

  if (!testPapers.length) throw new Error(`There is no paper for ${target}.`);
  if (!trainPapers.length) throw new Error(`There are no papers before ${target}, so nothing can be used to predict it.`);

  const model = scoreTopics(trainPapers, syllabus, options);
  const predicted = model.ranked.slice(0, model.k);
  const predictedIds = new Set(predicted.map((t) => t.id));

  const actualStats = buildStats(testPapers, syllabus);
  const actualIds = new Set(actualStats.topics.map((t) => t.id));
  const actualById = Object.fromEntries(actualStats.topics.map((t) => [t.id, t]));

  const matched = predicted.filter((t) => actualIds.has(t.id));
  const wrong = predicted.filter((t) => !actualIds.has(t.id));
  const missed = actualStats.topics.filter((t) => !predictedIds.has(t.id)).sort((a, b) => b.marks - a.marks);

  const precision = predicted.length ? matched.length / predicted.length : 0;
  const recall = actualIds.size ? matched.length / actualIds.size : 0;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;

  // Baseline: if we picked K topics at RANDOM from the syllabus, the expected
  // precision is (real topics / all syllabus topics). Our method should beat this.
  const syllabusSize = Object.keys(syllabus?.topicsById || {}).length || actualIds.size;
  const baselinePrecision = syllabusSize ? actualIds.size / syllabusSize : 0;

  // Marks covered: how many of the real paper's marks were on predicted topics.
  const totalActualMarks = actualStats.topics.reduce((s, t) => s + t.marks, 0);
  const coveredMarks = matched.reduce((s, t) => s + (actualById[t.id]?.marks || 0), 0);

  const brief = (t) => ({ id: t.id, name: t.name, unit: t.unit, score: t.score, years: t.years, marks: t.marks });

  return {
    targetYear: target,
    trainingYears: model.years,
    k: model.k,
    maxK: model.ranked.length,
    precision: pct(precision),
    recall: pct(recall),
    f1: pct(f1),
    baselinePrecision: pct(baselinePrecision),
    marksCovered: totalActualMarks ? pct(coveredMarks / totalActualMarks) : 0,
    predicted: predicted.map((t) => ({ ...brief(t), hit: actualIds.has(t.id) })),
    actual: actualStats.topics
      .map((t) => ({ id: t.id, name: t.name, unit: t.unit, marks: t.marks, predicted: predictedIds.has(t.id) }))
      .sort((a, b) => b.marks - a.marks),
    matched: matched.map(brief),
    missed: missed.map((t) => ({ id: t.id, name: t.name, unit: t.unit, marks: t.marks })),
    wrong: wrong.map(brief),
  };
}

/** Backtest every year that has at least one earlier year. Used for the trend chart. */
export function backtestAll(papers, syllabus, options = {}) {
  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);
  return years.slice(1).map((y) => {
    const r = backtest(papers, syllabus, y, options);
    return { year: y, k: r.k, precision: r.precision, recall: r.recall, f1: r.f1, baselinePrecision: r.baselinePrecision };
  });
}

/** Human-readable reason, e.g. "Appeared in 4 of 4 years (every year) · 31 marks in total · last asked in 2024". */
function reasonFor(t, totalYears) {
  const freq =
    t.yearCount === totalYears
      ? `Appeared in ${t.yearCount} of ${totalYears} years (every year)`
      : `Appeared in ${t.yearCount} of ${totalYears} years`;
  return `${freq} · ${t.marks} marks in total · last asked in ${t.lastSeen}`;
}

/**
 * The important topics guide for the NEXT year, using ALL papers.
 * Top K = "High" priority, next K = "Medium", the rest = "Low".
 */
export function buildGuide(papers, syllabus) {
  const model = scoreTopics(papers, syllabus);
  const { years, ranked, k } = model;
  const nextYear = years.length ? years[years.length - 1] + 1 : null;

  const topics = ranked.map((t, i) => ({
    rank: i + 1,
    id: t.id,
    name: t.name,
    unit: t.unit,
    score: t.score,
    priority: i < k ? 'High' : i < 2 * k ? 'Medium' : 'Low',
    reason: reasonFor(t, years.length),
    years: t.years,
    marks: t.marks,
    // Most recent past questions first (max 3)
    pastQuestions: [...t.questions].sort((a, b) => b.year - a.year).slice(0, 3),
  }));

  // Syllabus topics that never appeared. Still worth a quick look.
  const seen = new Set(ranked.map((t) => t.id));
  const neverAsked = Object.values(syllabus?.topicsById || {})
    .filter((t) => !seen.has(t.id))
    .map((t) => ({ id: t.id, name: t.name, unit: t.unit }));

  return { nextYear, basedOnYears: years, k, topics, neverAsked };
}

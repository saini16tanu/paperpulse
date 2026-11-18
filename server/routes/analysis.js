/**
 * Analysis routes (all for one university + subject)
 *   GET  /api/analysis/:university/:subjectCode/dashboard
 *   GET  /api/analysis/:university/:subjectCode/backtest?year=2024&k=12   (k is optional)
 *   GET  /api/analysis/:university/:subjectCode/guide
 *   POST /api/analysis/:university/:subjectCode/guide/likely-questions   (needs API key)
 */
import { Router } from 'express';
import Paper from '../models/Paper.js';
import { AppError } from '../middleware/errorHandler.js';
import { getSyllabus } from '../services/syllabus.js';
import { buildStats } from '../services/analysis.js';
import { backtest, backtestAll, buildGuide } from '../services/predictor.js';
import { aiLikelyQuestions, isAIEnabled, AIError } from '../services/aiTagger.js';

const router = Router();

/** Load the syllabus + papers for the subject in the URL. */
async function loadSubject(req) {
  const university = req.params.university.toUpperCase();
  const subjectCode = req.params.subjectCode.toUpperCase();
  const syllabus = getSyllabus(university, subjectCode);
  if (!syllabus) throw new AppError(404, `Unknown subject ${university} ${subjectCode}.`);

  const papers = await Paper.find({ university, subjectCode }).select('-rawText').sort({ year: 1 }).lean();
  if (!papers.length) {
    throw new AppError(404, 'No papers uploaded for this subject yet.', 'Upload a paper, or run "npm run seed" to load sample data.');
  }
  return { syllabus, papers, hasSample: papers.some((p) => p.isSample) };
}

router.get('/:university/:subjectCode/dashboard', async (req, res) => {
  const { syllabus, papers, hasSample } = await loadSubject(req);
  const stats = buildStats(papers, syllabus);

  const unitTitle = Object.fromEntries(syllabus.units.map((u) => [u.unit, u.title]));

  res.json({
    subject: { university: syllabus.university, subjectCode: syllabus.subjectCode, subjectName: syllabus.subjectName },
    hasSample,
    years: stats.years,
    totals: {
      papers: papers.length,
      questions: stats.questionCount,
      untagged: stats.untaggedCount,
      topicsSeen: stats.topics.length,
      syllabusTopics: Object.keys(syllabus.topicsById).length,
    },
    // Most frequent first, then most marks
    topics: stats.topics
      .map(({ questions, ...t }) => ({ ...t, questionCount: questions.length }))
      .sort((a, b) => b.yearCount - a.yearCount || b.marks - a.marks),
    units: stats.units
      .map((u) => ({ ...u, title: u.unit ? unitTitle[u.unit] || `Unit ${u.unit}` : 'Not mapped' }))
      .sort((a, b) => (a.unit ?? 99) - (b.unit ?? 99)),
    papers: papers.map((p) => ({
      _id: p._id,
      year: p.year,
      session: p.session,
      questionCount: p.questions.length,
      taggedBy: p.taggedBy,
      isSample: p.isSample,
    })),
  });
});

router.get('/:university/:subjectCode/backtest', async (req, res) => {
  const { syllabus, papers, hasSample } = await loadSubject(req);
  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);

  if (years.length < 2) {
    throw new AppError(400, 'Backtesting needs papers from at least 2 different years.', 'Upload one more year of papers.');
  }

  // Default target = the latest year
  const target = req.query.year ? Number(req.query.year) : years[years.length - 1];
  if (!years.includes(target)) throw new AppError(400, `No paper found for ${target}.`, `Available years: ${years.join(', ')}`);
  if (target === years[0]) {
    throw new AppError(400, `${target} is the first year, so there are no earlier papers to learn from.`, 'Pick a later year.');
  }

  // Optional: how many topics to predict. Empty = automatic default.
  const options = req.query.k ? { k: Number(req.query.k) } : {};
  if (options.k !== undefined && !(options.k >= 1)) throw new AppError(400, 'k must be a number of 1 or more.');

  res.json({
    hasSample,
    availableYears: years.slice(1), // years we can backtest
    result: backtest(papers, syllabus, target, options),
    trend: backtestAll(papers, syllabus, options),
  });
});

router.get('/:university/:subjectCode/guide', async (req, res) => {
  const { syllabus, papers, hasSample } = await loadSubject(req);
  const guide = buildGuide(papers, syllabus);
  // Send the latest backtest score with the guide, so students can see how much to trust it
  const trend = guide.basedOnYears.length >= 2 ? backtestAll(papers, syllabus) : [];
  res.json({ hasSample, subjectName: syllabus.subjectName, ...guide, trend });
});

router.post('/:university/:subjectCode/guide/likely-questions', async (req, res) => {
  if (!isAIEnabled()) {
    throw new AppError(400, 'AI likely questions need an Anthropic API key (Demo mode is on).', 'Add ANTHROPIC_API_KEY to server/.env and restart the server.');
  }
  const { syllabus, papers } = await loadSubject(req);
  const guide = buildGuide(papers, syllabus);
  const top = guide.topics
    .filter((t) => t.priority === 'High')
    .slice(0, 15)
    .map((t) => ({ id: t.id, name: t.name, pastQuestions: t.pastQuestions.map((q) => q.text) }));

  try {
    res.json({ likelyQuestions: await aiLikelyQuestions(syllabus, top) });
  } catch (err) {
    if (err instanceof AIError) throw new AppError(502, err.message, 'Please try again later. Past questions are still shown below.');
    throw err;
  }
});

export default router;

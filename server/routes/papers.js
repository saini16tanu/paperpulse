/**
 * Paper routes
 *   GET    /api/papers?university=AKTU&subjectCode=BCS301   list papers (without raw text)
 *   GET    /api/papers/:id                                  one paper with questions
 *   POST   /api/papers/upload                               upload + extract + tag + save
 *   DELETE /api/papers/:id                                  delete a paper
 */
import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import Paper from '../models/Paper.js';
import { AppError } from '../middleware/errorHandler.js';
import { extractText } from '../services/pdfService.js';
import { getSyllabus } from '../services/syllabus.js';
import { aiTagPaper, isAIEnabled, AIError } from '../services/aiTagger.js';
import { fallbackTagPaper } from '../services/fallbackTagger.js';

const router = Router();

// Keep the PDF in memory (we only need its text), max 10 MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    cb(isPdf ? null : new AppError(400, 'Only PDF files are allowed.', 'Please choose a .pdf file.'), isPdf);
  },
});

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid paper id.');
};

router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.university) filter.university = String(req.query.university).toUpperCase();
  if (req.query.subjectCode) filter.subjectCode = String(req.query.subjectCode).toUpperCase();

  const papers = await Paper.find(filter)
    .select('-rawText -questions.text')
    .sort({ year: 1 })
    .lean();

  res.json(
    papers.map((p) => ({
      _id: p._id,
      university: p.university,
      subjectCode: p.subjectCode,
      subjectName: p.subjectName,
      year: p.year,
      session: p.session,
      taggedBy: p.taggedBy,
      isSample: p.isSample,
      questionCount: p.questions.length,
      createdAt: p.createdAt,
    }))
  );
});

router.get('/:id', async (req, res) => {
  checkId(req.params.id);
  const paper = await Paper.findById(req.params.id).lean();
  if (!paper) throw new AppError(404, 'Paper not found.');
  res.json(paper);
});

router.post('/upload', upload.single('pdf'), async (req, res) => {
  // 1. Check the form fields
  const university = (req.body.university || 'AKTU').trim().toUpperCase();
  const subjectCode = (req.body.subjectCode || '').trim().toUpperCase();
  const session = (req.body.session || '').trim();
  const year = Number(req.body.year);
  const thisYear = new Date().getFullYear();

  if (!req.file) throw new AppError(400, 'No PDF file was uploaded.', 'Choose a question paper PDF and try again.');
  if (!subjectCode) throw new AppError(400, 'Subject is missing.', 'Select a subject from the list.');
  if (!Number.isInteger(year) || year < 1990 || year > thisYear + 1) {
    throw new AppError(400, 'Year is missing or invalid.', `Enter a year between 1990 and ${thisYear + 1}.`);
  }

  const syllabus = getSyllabus(university, subjectCode);
  if (!syllabus) {
    throw new AppError(
      400,
      `We do not have a syllabus file for ${university} ${subjectCode} yet.`,
      'Only subjects listed in the dropdown are supported right now.'
    );
  }

  // 2. Get text out of the PDF (throws a clear error for scanned/bad PDFs)
  const { text } = await extractText(req.file.buffer);

  // 3. Split into questions and tag topics: Claude first, keyword fallback if needed
  let questions;
  let taggedBy = 'keyword';
  let warning = null;

  if (isAIEnabled()) {
    try {
      questions = await aiTagPaper(text, syllabus);
      taggedBy = 'ai';
    } catch (err) {
      if (!(err instanceof AIError)) throw err;
      console.warn('[upload] AI tagging failed, using keyword fallback:', err.message);
      warning = `${err.message} We used simple keyword matching instead, so tags may be less accurate.`;
    }
  }
  if (!questions) questions = fallbackTagPaper(text, syllabus);

  if (!questions.length) {
    throw new AppError(
      422,
      'Text was found, but no questions could be identified in it.',
      'Make sure this is a question paper. Papers with a very unusual layout may not work in Demo mode.'
    );
  }

  // 4. Save
  const paper = await Paper.create({
    university,
    subjectCode,
    subjectName: syllabus.subjectName,
    year,
    session,
    rawText: text,
    questions,
    taggedBy,
  });

  const tagged = questions.filter((q) => q.topics.length).length;
  res.status(201).json({
    paper: { _id: paper._id, year, session, subjectCode, subjectName: paper.subjectName, taggedBy },
    summary: { questions: questions.length, taggedQuestions: tagged },
    warning,
  });
});

router.delete('/:id', async (req, res) => {
  checkId(req.params.id);
  const deleted = await Paper.findByIdAndDelete(req.params.id);
  if (!deleted) throw new AppError(404, 'Paper not found.');
  res.json({ ok: true });
});

export default router;

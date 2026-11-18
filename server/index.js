/**
 * PaperPulse API server (Express).
 *
 * Order of things:
 *   1. Load .env
 *   2. Set up middleware (CORS, JSON)
 *   3. Public routes that work without a database (/api/status, /api/subjects)
 *   4. "requireDB" guard, then routes that need the database
 *   5. Error handler (always last)
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB, isDBConnected } from './config/db.js';
import { errorHandler, AppError } from './middleware/errorHandler.js';
import { listSubjects } from './services/syllabus.js';
import { isAIEnabled } from './services/aiTagger.js';
import paperRoutes from './routes/papers.js';
import analysisRoutes from './routes/analysis.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

// Health/status: the frontend uses this to show the "Demo mode" badge
// and a warning when the database is down.
app.get('/api/status', (req, res) => {
  res.json({
    db: isDBConnected(),
    aiEnabled: isAIEnabled(),
    mode: isAIEnabled() ? 'ai' : 'demo',
    model: isAIEnabled() ? process.env.CLAUDE_MODEL || 'claude-sonnet-5-5' : null,
  });
});

// Subjects come from syllabus JSON files, so this works without the database.
app.get('/api/subjects', (req, res) => res.json(listSubjects()));

// Every route below needs MongoDB. Give a clear message if it is not connected.
const requireDB = (req, res, next) => {
  if (!isDBConnected()) {
    return next(
      new AppError(503, 'Database is not connected.', 'Check MONGODB_URI in server/.env and that your IP is allowed in MongoDB Atlas, then restart the server.')
    );
  }
  next();
};

// Express 5 passes errors from async route handlers to the error handler automatically.
app.use('/api/papers', requireDB, paperRoutes);
app.use('/api/analysis', requireDB, analysisRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[server] PaperPulse API running on http://localhost:${PORT}`);
  console.log(`[server] Mode: ${isAIEnabled() ? 'AI (Claude)' : 'Demo (keyword matching, no API key)'}`);
});

// Connect in the background. The server keeps running even if this fails.
connectDB(process.env.MONGODB_URI);

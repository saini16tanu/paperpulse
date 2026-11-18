/**
 * Seed script: loads 4 years (2021-2024) of SAMPLE AKTU BCS301 papers.
 *
 *   npm run seed
 *
 * - Papers are saved with isSample: true, so the UI shows a "Sample data" label.
 * - Questions are tagged with the same keyword tagger used in Demo mode,
 *   so this works without an API key.
 * - Running it again replaces the old sample papers. Your uploaded papers are not touched.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Paper from '../models/Paper.js';
import { getSyllabus } from '../services/syllabus.js';
import { tagTopics } from '../services/fallbackTagger.js';
import { SAMPLE_PAPERS, toRawText } from './sampleData.js';

const UNIVERSITY = 'AKTU';
const SUBJECT = 'BCS301';

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing. Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }

  const syllabus = getSyllabus(UNIVERSITY, SUBJECT);
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log('Connected to MongoDB');

  const removed = await Paper.deleteMany({ university: UNIVERSITY, subjectCode: SUBJECT, isSample: true });
  console.log(`Removed ${removed.deletedCount} old sample papers`);

  for (const sample of SAMPLE_PAPERS) {
    const questions = sample.questions.map(([marks, text]) => ({ text, marks, ...tagTopics(text, syllabus) }));
    await Paper.create({
      university: UNIVERSITY,
      subjectCode: SUBJECT,
      subjectName: syllabus.subjectName,
      year: sample.year,
      session: `${sample.session} (Sample)`, // different session name, so it never clashes with a real upload
      rawText: toRawText(sample),
      questions,
      taggedBy: 'keyword',
      isSample: true,
    });
    const untagged = questions.filter((q) => !q.topics.length).length;
    console.log(`Added sample ${sample.year}: ${questions.length} questions (${untagged} without a topic)`);
  }

  await mongoose.disconnect();
  console.log('Done. Start the server and open the dashboard for AKTU BCS301.');
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

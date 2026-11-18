/**
 * Paper model: one previous-year question paper for one subject.
 *
 * Questions are stored INSIDE the paper (as sub-documents), because we
 * always read a paper together with its questions.
 *
 * "university" is a normal field (not hard-coded anywhere), so adding a
 * new university later needs only new data, not new code.
 */
import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    marks: { type: Number, default: 0, min: 0 },
    unit: { type: Number, default: null }, // syllabus unit number (1-5 for AKTU)
    topics: { type: [String], default: [] }, // topic ids from the syllabus file
  },
  { _id: false }
);

const paperSchema = new mongoose.Schema(
  {
    university: { type: String, required: true, trim: true, uppercase: true, default: 'AKTU' },
    subjectCode: { type: String, required: true, trim: true, uppercase: true },
    subjectName: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1990, max: 2100 },
    session: { type: String, default: '', trim: true }, // e.g. "2023-24" or "Odd Sem"
    rawText: { type: String, default: '' },
    questions: { type: [questionSchema], default: [] },

    // How the questions were tagged: "ai" (Claude) or "keyword" (Demo mode fallback)
    taggedBy: { type: String, enum: ['ai', 'keyword'], default: 'keyword' },
    // true for papers created by the seed script. The UI shows a "Sample data" label.
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One paper per university + subject + year + session.
paperSchema.index({ university: 1, subjectCode: 1, year: 1, session: 1 }, { unique: true });

export default mongoose.model('Paper', paperSchema);

/**
 * Syllabus loader.
 *
 * Every subject has one JSON file in /syllabi/<university>/<SUBJECTCODE>.json.
 * The file lists the units and a FIXED list of topics with keywords.
 *
 * Why a fixed topic list? Backtesting compares topics across years. If the
 * topic names changed every year ("AVL tree" vs "AVL rotations"), we could
 * never match them. So the AI and the keyword fallback both must choose
 * topics only from this list.
 *
 * To add a new university or subject: add a new JSON file. No code change.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SYLLABI_DIR = path.join(here, '..', 'syllabi');

/** key = "AKTU::BCS301" -> syllabus object (with a topicsById lookup added) */
const cache = new Map();

const keyOf = (university, subjectCode) =>
  `${String(university).trim().toUpperCase()}::${String(subjectCode).trim().toUpperCase()}`;

/** Read every syllabus file once, when the server starts. */
function loadAll() {
  if (!fs.existsSync(SYLLABI_DIR)) return;
  for (const uniDir of fs.readdirSync(SYLLABI_DIR)) {
    const fullUniDir = path.join(SYLLABI_DIR, uniDir);
    if (!fs.statSync(fullUniDir).isDirectory()) continue;

    for (const file of fs.readdirSync(fullUniDir)) {
      if (!file.endsWith('.json')) continue;
      const syllabus = JSON.parse(fs.readFileSync(path.join(fullUniDir, file), 'utf8'));

      // Build a quick lookup: topic id -> { id, name, unit, keywords }
      syllabus.topicsById = {};
      for (const unit of syllabus.units) {
        for (const topic of unit.topics) {
          syllabus.topicsById[topic.id] = { ...topic, unit: unit.unit };
        }
      }
      cache.set(keyOf(syllabus.university, syllabus.subjectCode), syllabus);
    }
  }
}
loadAll();

/** Get one syllabus, or null if we do not have a file for it. */
export function getSyllabus(university, subjectCode) {
  return cache.get(keyOf(university, subjectCode)) || null;
}

/** Short list of all subjects we support (used by the Upload page dropdown). */
export function listSubjects() {
  return [...cache.values()].map((s) => ({
    university: s.university,
    subjectCode: s.subjectCode,
    subjectName: s.subjectName,
    units: s.units.map((u) => ({ unit: u.unit, title: u.title })),
  }));
}

/** Topic id -> readable name. Falls back to the id itself. */
export function topicName(syllabus, topicId) {
  return syllabus?.topicsById?.[topicId]?.name || topicId;
}

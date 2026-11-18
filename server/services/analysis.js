/**
 * Topic statistics from a list of papers.
 *
 * Input: papers (plain objects) for ONE university + subject.
 * Output: for every topic -> which years it appeared in, total marks, etc.
 *
 * This file has no database or AI code. It is pure JavaScript, so it is
 * easy to test and gives the same answer every time.
 */
import { topicName } from './syllabus.js';

/**
 * Build stats from papers.
 * If a question has 2 topics and 10 marks, each topic gets 5 marks
 * (we split marks so one question is not counted twice).
 */
export function buildStats(papers, syllabus) {
  const years = [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b);
  const topics = {}; // topicId -> stats
  const units = {}; // unit number -> stats
  const topicsByYear = {}; // year -> Set(topicId)
  let questionCount = 0;
  let untaggedCount = 0;

  for (const y of years) topicsByYear[y] = new Set();

  for (const paper of papers) {
    for (const q of paper.questions || []) {
      questionCount++;
      const marks = Number(q.marks) || 0;

      // Unit totals (for the per-unit charts)
      const unitKey = q.unit ?? 'unknown';
      units[unitKey] ??= { unit: q.unit ?? null, marks: 0, questions: 0, marksByYear: {} };
      units[unitKey].marks += marks;
      units[unitKey].questions += 1;
      units[unitKey].marksByYear[paper.year] = (units[unitKey].marksByYear[paper.year] || 0) + marks;

      if (!q.topics?.length) {
        untaggedCount++;
        continue;
      }

      const share = marks / q.topics.length;
      for (const id of q.topics) {
        topics[id] ??= {
          id,
          name: topicName(syllabus, id),
          unit: syllabus?.topicsById?.[id]?.unit ?? q.unit ?? null,
          years: new Set(),
          marks: 0,
          questions: [],
        };
        const t = topics[id];
        t.years.add(paper.year);
        t.marks += share;
        t.questions.push({ year: paper.year, text: q.text, marks });
        topicsByYear[paper.year].add(id);
      }
    }
  }

  // Convert Sets to sorted arrays and round marks, so it can be sent as JSON.
  const topicList = Object.values(topics).map((t) => ({
    ...t,
    years: [...t.years].sort((a, b) => a - b),
    yearCount: t.years.size,
    lastSeen: Math.max(...t.years),
    marks: Math.round(t.marks * 10) / 10,
  }));

  return { years, topics: topicList, units: Object.values(units), topicsByYear, questionCount, untaggedCount };
}

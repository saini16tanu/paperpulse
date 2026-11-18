/**
 * Demo-mode tagger (no AI).
 *
 * Used when ANTHROPIC_API_KEY is missing, or when the Claude call fails.
 * It does two simple jobs:
 *   1. splitQuestions(): cut the raw paper text into separate questions,
 *      using common AKTU patterns like "a.", "(b)", "Q3", "SECTION B".
 *   2. tagTopics(): find syllabus topics in a question by keyword matching.
 */

// Lines that are paper headers/instructions, not questions.
const NOISE = /^(roll\s*no|printed\s*pages|paper\s*(id|code)|sub(ject)?\s*code|time\s*:|total\s*marks|max(imum)?\.?\s*marks|note\s*:|b\.?\s*tech|(odd|even)\s*sem|theory\s*exam|attempt\s|section\s+[a-c]|q\.?\s*no|marks\s*$|\d+\s*$)/i;

// "2 x 10 = 20" -> 2 marks per question for this section (AKTU writes marks first).
const SECTION_MARKS = /(\d{1,2})\s*[x×X*]\s*(\d{1,2})\s*=\s*\d{1,3}/;

// Start of a question: "1.", "Q3", "Q.3)", "a.", "(b)", "c)", "3. (a)"
const QUESTION_START = /^\s*(?:Q\.?\s*\d{1,2}\s*[.):]?\s*|\d{1,2}\s*[.)]\s+)?(?:\(?([a-hA-H])\)|([a-hA-H])\.)\s+|^\s*(?:Q\.?\s*\d{1,2}\s*[.):]?|\d{1,2}\s*[.)])\s+/;

/** Remove "(CO2)", "[K3]", "10" style tags that AKTU adds at the end of a question. */
function cleanQuestion(text) {
  return text
    .replace(QUESTION_START, '')
    .replace(/[([]\s*(CO|K|BL)\s*-?\s*\d\s*[)\]]/gi, ' ')
    .replace(/\s+(CO|K)\s*-?\s*\d\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Split raw paper text into [{ text, marks }].
 * Not perfect, but good enough for clean, text-based papers.
 */
export function splitQuestions(rawText) {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const questions = [];
  let currentMarks = 0;
  let current = null;

  for (const line of lines) {
    const marksMatch = line.match(SECTION_MARKS);
    if (marksMatch) currentMarks = Number(marksMatch[1]);

    // Header / section instruction lines ("1. Attempt all questions... 2 x 7 = 14").
    // We remove a leading "1." first, so numbered instructions are caught too.
    const withoutNumber = line.replace(/^\s*(?:Q\.?\s*)?\d{1,2}\s*[.):]?\s*/i, '');
    if (marksMatch || NOISE.test(line) || NOISE.test(withoutNumber)) {
      if (current) questions.push(current); // it ends the current question
      current = null;
    } else if (QUESTION_START.test(line)) {
      if (current) questions.push(current);
      current = { text: line, marks: currentMarks };
    } else if (current) {
      current.text += ' ' + line; // question continues on the next line
    }
  }
  if (current) questions.push(current);

  return questions
    .map((q) => ({ text: cleanQuestion(q.text), marks: q.marks }))
    .filter((q) => q.text.length >= 15); // drop tiny fragments
}

/** Build the keyword list once per syllabus, longest keywords first. */
function keywordIndex(syllabus) {
  if (!syllabus._keywordIndex) {
    const list = [];
    for (const topic of Object.values(syllabus.topicsById)) {
      for (const kw of topic.keywords) {
        const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        list.push({ topicId: topic.id, unit: topic.unit, length: kw.length, re: new RegExp(`\\b${escaped}(?:s|es)?\\b`, 'g') });
      }
    }
    // Longest first, so "circular queue" wins over plain "queue".
    syllabus._keywordIndex = list.sort((a, b) => b.length - a.length);
  }
  return syllabus._keywordIndex;
}

/**
 * Find topics in one question.
 * When a long keyword matches, we blank out that text, so a shorter keyword
 * cannot match the same words again ("doubly linked list" should not ALSO
 * count as "singly linked list").
 */
export function tagTopics(questionText, syllabus) {
  let text = ' ' + questionText.toLowerCase() + ' ';
  const topics = new Set();
  const unitVotes = {};

  for (const { topicId, unit, re } of keywordIndex(syllabus)) {
    re.lastIndex = 0;
    if (re.test(text)) {
      topics.add(topicId);
      unitVotes[unit] = (unitVotes[unit] || 0) + 1;
      text = text.replace(re, (m) => ' '.repeat(m.length));
    }
  }

  // The question's unit = the unit with the most matched topics.
  const unit = Object.keys(unitVotes).length
    ? Number(Object.entries(unitVotes).sort((a, b) => b[1] - a[1])[0][0])
    : null;

  return { topics: [...topics], unit };
}

/** Full fallback pipeline: split + tag. */
export function fallbackTagPaper(rawText, syllabus) {
  return splitQuestions(rawText).map((q) => ({ ...q, ...tagTopics(q.text, syllabus) }));
}

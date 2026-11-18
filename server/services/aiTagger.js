/**
 * Claude (AI) tagger.
 *
 * Two jobs:
 *   1. aiTagPaper(): read the raw paper text, split it into questions and
 *      tag each one with marks, unit and topics.
 *   2. aiLikelyQuestions(): for the important-topics guide, write a few
 *      practice questions per topic in the style of past papers.
 *
 * We use "structured outputs": we give Claude a schema (made with zod) and
 * the SDK checks that the answer matches it. The topic field is an ENUM of
 * syllabus topic ids, so Claude cannot invent new topic names.
 */
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const MODEL = () => process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';

/** Demo mode = no API key. Checked on every call so .env changes apply after restart. */
export const isAIEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY?.trim());

let client = null;
function getClient() {
  if (!client) client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
  return client;
}

/** Error type the routes can catch to switch to the keyword fallback. */
export class AIError extends Error {}

/** Turn any SDK error into a short, user-friendly AIError. */
function toAIError(err) {
  if (err instanceof AIError) return err;
  if (err instanceof Anthropic.AuthenticationError) return new AIError('The Anthropic API key is invalid.');
  if (err instanceof Anthropic.RateLimitError) return new AIError('The AI service is busy (rate limit).');
  if (err instanceof Anthropic.BadRequestError) return new AIError(`The AI request was rejected: ${err.message}`);
  if (err instanceof Anthropic.APIConnectionError) return new AIError('Could not reach the AI service (network problem).');
  if (err instanceof Anthropic.APIError) return new AIError(`AI service error (${err.status}).`);
  return new AIError(`AI processing failed: ${err.message}`);
}

/** Send one structured-output request and return the parsed object. */
async function askStructured({ system, prompt, schema, maxTokens = 16000 }) {
  try {
    const response = await getClient().messages.parse({
      model: MODEL(),
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: prompt }],
      output_config: { format: zodOutputFormat(schema) },
    });

    if (response.stop_reason === 'refusal') throw new AIError('The AI declined to process this text.');
    if (response.stop_reason === 'max_tokens') throw new AIError('The paper was too long for one AI request.');
    if (!response.parsed_output) throw new AIError('The AI answer was not in the expected format.');
    return response.parsed_output;
  } catch (err) {
    throw toAIError(err);
  }
}

/** Short text version of the syllabus that we put in the prompt. */
function syllabusForPrompt(syllabus) {
  return syllabus.units
    .map((u) => `Unit ${u.unit}: ${u.title}\n` + u.topics.map((t) => `  - ${t.id}: ${t.name}`).join('\n'))
    .join('\n');
}

/**
 * Split + tag a full paper with Claude.
 * Returns [{ text, marks, unit, topics[] }].
 */
export async function aiTagPaper(rawText, syllabus) {
  const topicIds = Object.keys(syllabus.topicsById);
  const unitNumbers = syllabus.units.map((u) => u.unit);

  const schema = z.object({
    questions: z.array(
      z.object({
        text: z.string(),
        marks: z.number(),
        unit: z.number().int().nullable(),
        topics: z.array(z.enum(topicIds)),
      })
    ),
  });

  const system =
    'You read university exam question papers and turn them into clean, structured data. ' +
    'You only use topic ids from the syllabus list you are given.';

  const prompt = `Below is the text of a ${syllabus.university} ${syllabus.subjectCode} (${syllabus.subjectName}) question paper, extracted from a PDF. The text may have broken lines and page noise.

Syllabus topics (id: name), grouped by unit:
${syllabusForPrompt(syllabus)}

Instructions:
- List every question and sub-question (a, b, c...) as a separate item. Skip headers, instructions, roll number boxes and similar lines.
- "text": the question wording, cleaned up (fix broken lines, remove CO/K level tags).
- "marks": marks for that question. AKTU papers usually say marks per section, like "2 x 10 = 20" (2 marks each). Use 0 if you cannot tell.
- "unit": the syllabus unit number (one of ${unitNumbers.join(', ')}), or null if it fits none.
- "topics": 1-3 topic ids from the list above that the question is mainly about. Use an empty list if no topic fits.

Paper text:
<paper>
${rawText}
</paper>`;

  const result = await askStructured({ system, prompt, schema });

  // Extra safety: keep only valid units and topics, and drop empty questions.
  return result.questions
    .filter((q) => q.text?.trim())
    .map((q) => ({
      text: q.text.trim(),
      marks: Math.max(0, Number(q.marks) || 0),
      unit: unitNumbers.includes(q.unit) ? q.unit : null,
      topics: [...new Set(q.topics.filter((t) => syllabus.topicsById[t]))],
    }));
}

/**
 * Write likely practice questions for the top topics of the guide.
 * topics = [{ id, name, pastQuestions: [string] }]
 * Returns { [topicId]: [question, ...] }
 */
export async function aiLikelyQuestions(syllabus, topics) {
  const schema = z.object({
    items: z.array(z.object({ topicId: z.enum(topics.map((t) => t.id)), questions: z.array(z.string()) })),
  });

  const list = topics
    .map((t) => `- ${t.id} (${t.name}). Past questions:\n${t.pastQuestions.slice(0, 4).map((q) => `    * ${q}`).join('\n')}`)
    .join('\n');

  const prompt = `You help students revise ${syllabus.university} ${syllabus.subjectCode} (${syllabus.subjectName}).
For each topic below, write 2 or 3 likely exam questions in the same style and level as the past questions.
Write them as practice questions. Do not claim they will appear in the exam.

${list}`;

  const result = await askStructured({
    system: 'You write clear practice questions for university exam revision.',
    prompt,
    schema,
    maxTokens: 8000,
  });

  const out = {};
  for (const item of result.items) out[item.topicId] = item.questions.slice(0, 3);
  return out;
}

/**
 * Upload page: choose university, subject, year, session and a PDF.
 * After upload, shows how many questions were found, plus the list of
 * papers already saved for this subject (with a delete button).
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useApi } from '../hooks/useApi';
import { useSubject } from '../SubjectContext';
import { Badge, Card, ErrorBox, Loader } from '../components/ui';

const thisYear = new Date().getFullYear();

export default function UploadPage() {
  const { subjects, subject, setSubject, status } = useSubject();
  const universities = useMemo(() => [...new Set(subjects.map((s) => s.university))], [subjects]);

  const [university, setUniversity] = useState('AKTU');
  const [year, setYear] = useState(String(thisYear - 1));
  const [session, setSession] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const subjectsForUni = subjects.filter((s) => s.university === university);
  const selected = subject?.university === university ? subject : subjectsForUni[0];

  const papers = useApi(() => (selected ? api.papers(selected) : new Promise(() => {})), [selected?.university, selected?.subjectCode]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);

    // Simple checks before we send anything
    if (!file) return setError({ message: 'Please choose a PDF file.' });
    if (!selected) return setError({ message: 'Please choose a subject.' });
    if (!/^\d{4}$/.test(year)) return setError({ message: 'Please enter a 4-digit year, for example 2024.' });

    const form = new FormData();
    form.append('pdf', file);
    form.append('university', university);
    form.append('subjectCode', selected.subjectCode);
    form.append('year', year);
    form.append('session', session);

    setBusy(true);
    try {
      const res = await api.upload(form);
      setResult(res);
      setFile(null);
      e.target.reset();
      papers.reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(paper) {
    if (!window.confirm(`Delete the ${paper.year} paper (${paper.session || 'no session'})? This cannot be undone.`)) return;
    try {
      await api.deletePaper(paper._id);
      papers.reload();
    } catch (err) {
      setError(err);
    }
  }

  const input = 'w-full rounded-lg border border-line bg-surface px-3 py-2';

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <div>
          <h1 className="text-2xl font-semibold">Upload a question paper</h1>
          <p className="mt-1 text-ink-2">
            Upload a previous year paper as a PDF. We read the text, split it into questions and tag each question with its
            syllabus unit and topics.
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">University</span>
                <select className={input} value={university} onChange={(e) => setUniversity(e.target.value)}>
                  {(universities.length ? universities : ['AKTU']).map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Subject</span>
                <select
                  className={input}
                  value={selected?.subjectCode || ''}
                  onChange={(e) => setSubject(subjectsForUni.find((s) => s.subjectCode === e.target.value))}
                >
                  {subjectsForUni.map((s) => (
                    <option key={s.subjectCode} value={s.subjectCode}>
                      {s.subjectCode} · {s.subjectName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Exam year</span>
                <input className={input} inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.trim())} placeholder="2024" required />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  Session <span className="font-normal text-muted">(optional)</span>
                </span>
                <input className={input} value={session} onChange={(e) => setSession(e.target.value)} placeholder="2023-24 or Back Paper" />
              </label>
            </div>

            <label className="block text-sm">
              <span className="mb-1 block font-medium">Question paper PDF</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full rounded-lg border border-dashed border-line bg-surface-2 p-4 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-white"
              />
              <span className="mt-1 block text-xs text-muted">Text-based PDF, max 10 MB. Scanned photos cannot be read yet.</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-accent px-4 py-2.5 font-medium text-white hover:opacity-90 disabled:opacity-60 sm:w-auto"
            >
              {busy ? (status?.aiEnabled ? 'Reading and tagging with AI…' : 'Reading and tagging…') : 'Upload and analyze'}
            </button>
            {busy && status?.aiEnabled && <p className="text-xs text-muted">AI tagging can take up to a minute for a full paper.</p>}
          </form>
        </Card>

        <ErrorBox error={error} />

        {result && (
          <div role="status" className="rounded-xl border border-good/40 bg-good-bg p-4">
            <p className="font-medium">
              ✓ Saved {result.paper.subjectCode} {result.paper.year} paper: {result.summary.questions} questions found,{' '}
              {result.summary.taggedQuestions} tagged with topics.
            </p>
            <p className="mt-1 text-sm text-ink-2">Tagged by: {result.paper.taggedBy === 'ai' ? 'Claude (AI)' : 'keyword matching (Demo mode)'}</p>
            {result.warning && <p className="mt-2 text-sm">⚠️ {result.warning}</p>}
            <Link to="/" className="mt-3 inline-block text-sm font-medium text-accent-ink underline">
              Open the dashboard →
            </Link>
          </div>
        )}
      </div>

      <div className="lg:col-span-2">
        <Card title="Saved papers" subtitle={selected ? `${selected.university} ${selected.subjectCode} · ${selected.subjectName}` : ''}>
          {papers.loading && <Loader />}
          <ErrorBox error={papers.error} onRetry={papers.reload} />
          {papers.data?.length === 0 && <p className="text-sm text-ink-2">No papers yet. Upload one, or run the seed script.</p>}
          <ul className="divide-y divide-line">
            {papers.data?.map((p) => (
              <li key={p._id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="font-medium">
                    {p.year} <span className="font-normal text-ink-2">{p.session}</span>
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge>{p.questionCount} questions</Badge>
                    {p.isSample && <Badge tone="warning">Sample data</Badge>}
                    <Badge tone={p.taggedBy === 'ai' ? 'accent' : 'neutral'}>{p.taggedBy === 'ai' ? 'AI tagged' : 'Keyword tagged'}</Badge>
                  </div>
                </div>
                <button onClick={() => handleDelete(p)} className="rounded-lg px-2 py-1 text-sm text-ink-2 hover:bg-critical-bg" aria-label={`Delete ${p.year} paper`}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

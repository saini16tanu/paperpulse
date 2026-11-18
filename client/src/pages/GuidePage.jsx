/**
 * Important topics and likely questions for next year.
 * Uses ALL uploaded years. Each topic shows a reason and past questions.
 * With an API key, Claude can also write practice questions per topic.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useApi } from '../hooks/useApi';
import { useChartColors, unitColor } from '../hooks/useChartColors';
import { useSubject } from '../SubjectContext';
import { Badge, Card, DISCLAIMER, Empty, ErrorBox, Loader, SampleBanner } from '../components/ui';

const PRIORITY_TONE = { High: 'critical', Medium: 'warning', Low: 'neutral' };

export default function GuidePage() {
  const { subject, subjects, status } = useSubject();
  const colors = useChartColors();
  const [priority, setPriority] = useState('High');
  const [unit, setUnit] = useState('all');
  const [aiState, setAiState] = useState({ loading: false, error: null, questions: null });

  const { data, error, loading, reload } = useApi(
    () => (subject ? api.guide(subject) : new Promise(() => {})),
    [subject?.university, subject?.subjectCode]
  );

  if (!subject || loading) return <Loader text="Building the guide…" />;
  if (error?.status === 404) {
    return (
      <Empty title="No papers for this subject yet">
        <Link to="/upload" className="font-medium text-accent-ink underline">Upload papers</Link> to build the important topics guide.
      </Empty>
    );
  }
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const unitTitles = Object.fromEntries(
    (subjects.find((s) => s.subjectCode === subject.subjectCode && s.university === subject.university)?.units || []).map((u) => [u.unit, u.title])
  );
  const latest = data.trend[data.trend.length - 1];
  const shown = data.topics.filter((t) => (priority === 'All' || t.priority === priority) && (unit === 'all' || String(t.unit) === unit));

  async function generateLikely() {
    setAiState({ loading: true, error: null, questions: null });
    try {
      const res = await api.likelyQuestions(subject);
      setAiState({ loading: false, error: null, questions: res.likelyQuestions });
    } catch (err) {
      setAiState({ loading: false, error: err, questions: null });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Important topics and likely questions {data.nextYear && `for ${data.nextYear}`}</h1>
        <p className="mt-1 text-ink-2">
          {data.subjectName} · based on {data.basedOnYears.length} papers ({data.basedOnYears.join(', ')})
        </p>
        <p className="mt-2 max-w-3xl text-sm text-muted">{DISCLAIMER}</p>
      </div>

      <SampleBanner show={data.hasSample} />

      <div className="grid gap-3 md:grid-cols-2">
        {latest && (
          <div className="rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="font-medium">How much can you trust this?</p>
            <p className="mt-1 text-ink-2">
              When we tested this method on the {latest.year} paper (using only older papers),{' '}
              <strong className="text-ink">{latest.precision}%</strong> of the predicted topics really appeared. A random pick would get about{' '}
              {latest.baselinePrecision}%.{' '}
              <Link to="/backtest" className="text-accent-ink underline">See the backtest</Link>
            </p>
          </div>
        )}
        <div className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-2">
          <p className="font-medium text-ink">How topics are ranked</p>
          <p className="mt-1">
            50% how often a topic appeared, 30% how recently, 20% how many marks it carried. The top {data.k} are{' '}
            <strong className="text-ink">High</strong> priority, the next {data.k} are Medium.
          </p>
        </div>
      </div>

      {/* Filters + AI button in one row */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-line bg-surface p-0.5 text-sm" role="group" aria-label="Priority filter">
          {['High', 'Medium', 'Low', 'All'].map((p) => (
            <button
              key={p}
              onClick={() => setPriority(p)}
              aria-pressed={priority === p}
              className={`rounded-md px-3 py-1.5 ${priority === p ? 'bg-accent text-white' : 'text-ink-2 hover:bg-surface-2'}`}
            >
              {p}
            </button>
          ))}
        </div>
        <select className="rounded-lg border border-line bg-surface px-2 py-2 text-sm" value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Filter by unit">
          <option value="all">All units</option>
          {Object.entries(unitTitles).map(([u, title]) => (
            <option key={u} value={u}>Unit {u}: {title}</option>
          ))}
        </select>
        <div className="ml-auto">
          <button
            onClick={generateLikely}
            disabled={!status?.aiEnabled || aiState.loading}
            title={status?.aiEnabled ? '' : 'Needs an Anthropic API key (Demo mode is on)'}
            className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiState.loading ? 'Writing questions…' : '✨ Write likely questions with AI'}
          </button>
          {!status?.aiEnabled && <p className="mt-1 text-right text-xs text-muted">Available when an API key is set</p>}
        </div>
      </div>

      <ErrorBox error={aiState.error} />

      <ol className="space-y-3">
        {shown.map((t) => (
          <li key={t.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
              <span className="tabular text-lg font-semibold text-muted">#{t.rank}</span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{t.name}</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-2">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: unitColor(colors, t.unit) }} />
                  Unit {t.unit}{unitTitles[t.unit] ? `: ${unitTitles[t.unit]}` : ''}
                </p>
              </div>
              <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority} priority</Badge>
            </div>

            <p className="mt-2 text-sm">{t.reason}</p>

            {aiState.questions?.[t.id] && (
              <div className="mt-3 rounded-lg bg-accent/10 p-3 text-sm">
                <p className="mb-1 font-medium">Likely questions (AI practice questions)</p>
                <ul className="list-disc space-y-1 pl-5">
                  {aiState.questions[t.id].map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            )}

            <details className="mt-2 text-sm">
              <summary className="cursor-pointer text-ink-2">Past questions on this topic</summary>
              <ul className="mt-2 space-y-1.5">
                {t.pastQuestions.map((q, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="tabular shrink-0 text-muted">{q.year}</span>
                    <span>{q.text} {q.marks > 0 && <span className="text-muted">({q.marks} marks)</span>}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
        {shown.length === 0 && <p className="text-sm text-ink-2">No topics match these filters.</p>}
      </ol>

      {data.neverAsked.length > 0 && (
        <Card title="Not asked in these years" subtitle="Still part of the syllabus. Give them a quick read.">
          <div className="flex flex-wrap gap-1.5">
            {data.neverAsked.map((t) => (
              <Badge key={t.id}>Unit {t.unit} · {t.name}</Badge>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

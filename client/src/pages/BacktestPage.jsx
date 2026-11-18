/**
 * Backtesting page.
 * Pick a target year. We use ONLY earlier papers to choose important topics,
 * then compare them with the real paper of that year.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { useApi } from '../hooks/useApi';
import { useChartColors } from '../hooks/useChartColors';
import { useSubject } from '../SubjectContext';
import { Card, ChartTooltip, Empty, ErrorBox, Loader, SampleBanner, Stat } from '../components/ui';

export default function BacktestPage() {
  const { subject } = useSubject();
  const [year, setYear] = useState(null); // null = latest year
  const [k, setK] = useState(null); // null = automatic

  const { data, error, loading, reload } = useApi(
    () => (subject ? api.backtest(subject, year, k) : new Promise(() => {})),
    [subject?.university, subject?.subjectCode, year, k]
  );

  if (!subject || (loading && !data)) return <Loader text="Running backtest…" />;
  if (error?.status === 404) {
    return (
      <Empty title="No papers for this subject yet">
        <Link to="/upload" className="font-medium text-accent-ink underline">Upload papers</Link> from at least 2 years to run a backtest.
      </Empty>
    );
  }
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const r = data.result;
  const firstYear = r.trainingYears[0];
  const lastTrain = r.trainingYears[r.trainingYears.length - 1];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Backtesting</h1>
        <p className="mt-1 max-w-3xl text-ink-2">
          Can past papers really point to important topics? Here we test it. We hide one year's paper, use only the
          earlier papers to pick the important topics, and then check them against the real paper.
        </p>
      </div>

      <SampleBanner show={data.hasSample} />

      {/* Controls in one row */}
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-line bg-surface p-4">
        <label className="text-sm">
          <span className="mb-1 block font-medium">Target year</span>
          <select className="rounded-lg border border-line bg-surface px-3 py-2" value={r.targetYear} onChange={(e) => setYear(Number(e.target.value))}>
            {data.availableYears.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="min-w-[220px] flex-1 text-sm">
          <span className="mb-1 block font-medium">
            Topics to predict: <span className="tabular">{r.k}</span> {k === null && <span className="font-normal text-muted">(automatic)</span>}
          </span>
          <input type="range" min={1} max={r.maxK} value={r.k} onChange={(e) => setK(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </label>
        {k !== null && (
          <button onClick={() => setK(null)} className="rounded-lg border border-line px-3 py-2 text-sm hover:bg-surface-2">
            Reset to automatic
          </button>
        )}
        {loading && <span className="text-sm text-muted">Updating…</span>}
      </div>

      <p className="rounded-xl bg-surface-2 px-4 py-3 text-sm">
        We used papers from <strong>{firstYear === lastTrain ? firstYear : `${firstYear}–${lastTrain}`}</strong> only, picked the top{' '}
        <strong>{r.k}</strong> topics, and compared them with the real <strong>{r.targetYear}</strong> paper.
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Precision" value={`${r.precision}%`} note="of predicted topics really appeared" />
        <Stat label="Recall" value={`${r.recall}%`} note="of real topics were predicted" />
        <Stat label="Marks covered" value={`${r.marksCovered}%`} note="of the real paper's marks" />
        <Stat label="Random guess" value={`${r.baselinePrecision}%`} note="precision if topics were picked at random" />
      </div>

      {/* Side by side: predicted vs actual */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card title={`Predicted (top ${r.k})`} subtitle={`Chosen from ${r.trainingYears.join(', ')}`}>
          <ul className="space-y-1.5">
            {r.predicted.map((t, i) => (
              <TopicRow key={t.id} rank={i + 1} name={t.name} unit={t.unit} status={t.hit ? 'good' : 'critical'} label={t.hit ? 'Appeared' : 'Did not appear'} />
            ))}
          </ul>
        </Card>
        <Card title={`Actual ${r.targetYear} paper`} subtitle={`${r.actual.length} topics, most marks first`}>
          <ul className="space-y-1.5">
            {r.actual.map((t) => (
              <TopicRow key={t.id} name={t.name} unit={t.unit} extra={`${t.marks} marks`} status={t.predicted ? 'good' : 'warning'} label={t.predicted ? 'Predicted' : 'Missed'} />
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ChipList title="Matched" icon="✓" tone="good" items={r.matched} empty="No matches." />
        <ChipList title="Missed" icon="!" tone="warning" items={r.missed} empty="Nothing missed." />
        <ChipList title="Wrongly predicted" icon="✗" tone="critical" items={r.wrong} empty="No wrong predictions." />
      </div>

      {data.trend.length > 1 && <TrendChart trend={data.trend} />}
    </div>
  );
}

/** One topic line with a status marker (icon + word, not color alone). */
function TopicRow({ rank, name, unit, extra, status, label }) {
  const icon = { good: '✓', warning: '!', critical: '✗' }[status];
  const tone = { good: 'bg-good-bg text-good-ink', warning: 'bg-warning-bg', critical: 'bg-critical-bg' }[status];
  return (
    <li className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
      {rank && <span className="tabular w-5 text-right text-muted">{rank}</span>}
      <span className="min-w-0 flex-1">
        {name} <span className="text-muted">· Unit {unit ?? '–'}{extra ? ` · ${extra}` : ''}</span>
      </span>
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>
        {icon} {label}
      </span>
    </li>
  );
}

function ChipList({ title, icon, tone, items, empty }) {
  const bg = { good: 'bg-good-bg', warning: 'bg-warning-bg', critical: 'bg-critical-bg' }[tone];
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <h3 className="mb-2 font-semibold">
        {icon} {title} <span className="font-normal text-muted">({items.length})</span>
      </h3>
      {items.length === 0 && <p className="text-sm text-muted">{empty}</p>}
      <div className="flex flex-wrap gap-1.5">
        {items.map((t) => (
          <span key={t.id} className={`rounded-full px-2.5 py-1 text-xs ${bg}`}>{t.name}</span>
        ))}
      </div>
    </div>
  );
}

/** Precision and recall for every year we can backtest, with the random baseline. */
function TrendChart({ trend }) {
  const colors = useChartColors();
  const axis = { stroke: colors.axis, tick: { fill: colors.muted, fontSize: 12 }, tickLine: false };
  const lines = [
    { key: 'precision', name: 'Precision', color: colors['series-1'] },
    { key: 'recall', name: 'Recall', color: colors['series-2'] },
    { key: 'baselinePrecision', name: 'Random guess', color: colors.muted, dash: '5 4' },
  ];

  return (
    <Card title="Accuracy year by year" subtitle="Each year is predicted only from the years before it. More past years usually means better results.">
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trend.map((t) => ({ ...t, year: String(t.year) }))} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={colors.line} />
            <XAxis dataKey="year" {...axis} />
            <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} {...axis} />
            <Tooltip
              cursor={{ stroke: colors.axis }}
              content={
                <ChartTooltip
                  render={(payload, label) => (
                    <>
                      <p className="mb-1 font-medium">Target year {label}</p>
                      {payload.map((p) => (
                        <p key={p.dataKey} className="flex items-center gap-2 text-ink-2">
                          <span className="inline-block h-0.5 w-3" style={{ background: p.color }} />
                          {p.name}: {p.value}%
                        </p>
                      ))}
                    </>
                  )}
                />
              }
            />
            <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: colors['ink-2'] }}>{v}</span>} />
            {lines.map((l) => (
              <Line
                key={l.key}
                dataKey={l.key}
                name={l.name}
                stroke={l.color}
                strokeWidth={2}
                strokeDasharray={l.dash}
                dot={{ r: 4, strokeWidth: 2, stroke: colors.surface, fill: l.color }}
                activeDot={{ r: 5, stroke: colors.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

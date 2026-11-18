/**
 * Subject dashboard:
 *   - summary numbers
 *   - most repeated topics (how many years each topic appeared)
 *   - marks per unit, and marks per unit year by year (+ table view)
 *   - full topic table with a year-by-year strip
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { useApi } from '../hooks/useApi';
import { useChartColors, unitColor } from '../hooks/useChartColors';
import { useSubject } from '../SubjectContext';
import { Badge, Card, ChartTooltip, Empty, ErrorBox, Loader, SampleBanner, Stat } from '../components/ui';

export default function DashboardPage() {
  const { subject } = useSubject();
  const { data, error, loading, reload } = useApi(
    () => (subject ? api.dashboard(subject) : new Promise(() => {})),
    [subject?.university, subject?.subjectCode]
  );

  if (!subject || loading) return <Loader />;
  if (error?.status === 404) {
    return (
      <Empty title="No papers for this subject yet">
        <Link to="/upload" className="font-medium text-accent-ink underline">Upload a paper</Link> or run{' '}
        <code className="rounded bg-surface-2 px-1">npm run seed</code> in the server folder to load sample data.
      </Empty>
    );
  }
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return <Dashboard data={data} />;
}

function Dashboard({ data }) {
  const colors = useChartColors();
  const [unitFilter, setUnitFilter] = useState('all');
  const { years, totals, topics, units, subject } = data;
  const mappedUnits = units.filter((u) => u.unit);

  // Top 15 topics for the bar chart
  const topTopics = topics.slice(0, 15).map((t) => ({ ...t, label: t.name }));

  // One row per year, one column per unit: { year: 2021, u1: 20, u2: 14, ... }
  const unitsByYear = useMemo(
    () =>
      years.map((y) => {
        const row = { year: String(y) };
        for (const u of mappedUnits) row[`u${u.unit}`] = Math.round(u.marksByYear[y] || 0);
        return row;
      }),
    [years, mappedUnits]
  );

  const shownTopics = unitFilter === 'all' ? topics : topics.filter((t) => String(t.unit) === unitFilter);
  // On small screens, give topic labels less room
  const narrow = useNarrow();
  const axisProps = { stroke: colors.axis, tick: { fill: colors.muted, fontSize: 12 }, tickLine: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {subject.subjectName} <span className="text-ink-2">({subject.university} {subject.subjectCode})</span>
        </h1>
        <p className="mt-1 text-ink-2">
          Topic analysis of {totals.papers} papers from {years[0]} to {years[years.length - 1]}.
        </p>
      </div>

      <SampleBanner show={data.hasSample} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Papers" value={totals.papers} note={`${years.length} years`} />
        <Stat label="Questions" value={totals.questions} note={totals.untagged ? `${totals.untagged} without a topic` : 'all tagged'} />
        <Stat label="Topics asked" value={`${totals.topicsSeen} / ${totals.syllabusTopics}`} note="of the syllabus topic list" />
        <Stat label="Asked every year" value={topics.filter((t) => t.yearCount === years.length).length} note="topics" />
      </div>

      <Card title="Most repeated topics" subtitle={`How many of the ${years.length} years each topic appeared in (top 15)`}>
        <div style={{ height: Math.max(280, topTopics.length * 30) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topTopics} layout="vertical" margin={{ left: 0, right: 36, top: 4, bottom: 4 }}>
              <CartesianGrid horizontal={false} stroke={colors.line} />
              <XAxis type="number" domain={[0, years.length]} ticks={years.map((_, i) => i + 1)} allowDecimals={false} {...axisProps} />
              <YAxis type="category" dataKey="label" width={narrow ? 118 : 190} {...axisProps} interval={0} tick={<TopicTick fill={colors['ink-2']} maxChars={narrow ? 16 : 26} />} />
              <Tooltip
                cursor={{ fill: colors.line, opacity: 0.5 }}
                content={
                  <ChartTooltip
                    render={([p]) => (
                      <>
                        <p className="font-medium">{p.payload.name}</p>
                        <p className="text-ink-2">Unit {p.payload.unit} · {p.payload.yearCount} of {years.length} years</p>
                        <p className="text-ink-2">{p.payload.marks} marks · years: {p.payload.years.join(', ')}</p>
                      </>
                    )}
                  />
                }
              />
              <Bar dataKey="yearCount" fill={colors.accent} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="yearCount" position="right" fill={colors['ink-2']} fontSize={12} formatter={(v) => `${v}/${years.length}`} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Marks by unit" subtitle="Total marks across all papers">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mappedUnits} margin={{ top: 20, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={colors.line} />
                <XAxis dataKey="unit" tickFormatter={(u) => `Unit ${u}`} {...axisProps} />
                <YAxis {...axisProps} />
                <Tooltip
                  cursor={{ fill: colors.line, opacity: 0.5 }}
                  content={
                    <ChartTooltip
                      render={([p]) => (
                        <>
                          <p className="font-medium">Unit {p.payload.unit}: {p.payload.title}</p>
                          <p className="text-ink-2">{Math.round(p.payload.marks)} marks · {p.payload.questions} questions</p>
                        </>
                      )}
                    />
                  }
                />
                <Bar dataKey="marks" barSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {mappedUnits.map((u) => (
                    <Cell key={u.unit} fill={unitColor(colors, u.unit)} />
                  ))}
                  <LabelList dataKey="marks" position="top" fill={colors['ink-2']} fontSize={12} formatter={(v) => Math.round(v)} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Marks per unit, year by year" subtitle="Shows if a unit is getting more or less weight">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={unitsByYear} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={colors.line} />
                <XAxis dataKey="year" {...axisProps} />
                <YAxis {...axisProps} />
                <Tooltip
                  cursor={{ fill: colors.line, opacity: 0.5 }}
                  content={
                    <ChartTooltip
                      render={(payload, label) => (
                        <>
                          <p className="mb-1 font-medium">{label}</p>
                          {[...payload].reverse().map((p) => (
                            <p key={p.dataKey} className="flex items-center gap-2 text-ink-2">
                              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
                              {p.name}: {p.value} marks
                            </p>
                          ))}
                        </>
                      )}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12 }} iconType="square" iconSize={10} formatter={(v) => <span style={{ color: colors['ink-2'] }}>{v}</span>} />
                {mappedUnits.map((u) => (
                  // A 2px surface-colored edge leaves a small gap between stacked parts
                  <Bar key={u.unit} dataKey={`u${u.unit}`} name={`Unit ${u.unit}`} stackId="a" fill={unitColor(colors, u.unit)} stroke={colors.surface} strokeWidth={2} barSize={28} isAnimationActive={false} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Table view of the same numbers (easier to read exact values) */}
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-ink-2">Show as table</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="tabular w-full text-left">
                <thead className="text-ink-2">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Year</th>
                    {mappedUnits.map((u) => (
                      <th key={u.unit} className="py-1 pr-3 text-right font-medium">Unit {u.unit}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {unitsByYear.map((row) => (
                    <tr key={row.year} className="border-t border-line">
                      <td className="py-1 pr-3">{row.year}</td>
                      {mappedUnits.map((u) => (
                        <td key={u.unit} className="py-1 pr-3 text-right">{row[`u${u.unit}`]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Card>
      </div>

      <Card
        title="All topics"
        subtitle="Filled box = the topic was asked that year"
        action={
          <select className="rounded-lg border border-line bg-surface px-2 py-1.5 text-sm" value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} aria-label="Filter by unit">
            <option value="all">All units</option>
            {mappedUnits.map((u) => (
              <option key={u.unit} value={String(u.unit)}>Unit {u.unit}: {u.title}</option>
            ))}
          </select>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-ink-2">
              <tr>
                <th className="py-2 pr-3 font-medium">Topic</th>
                <th className="py-2 pr-3 font-medium">Unit</th>
                <th className="py-2 pr-3 font-medium">Years asked</th>
                <th className="py-2 pr-3 text-right font-medium">Marks</th>
                <th className="py-2 text-right font-medium">Questions</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {shownTopics.map((t) => (
                <tr key={t.id} className="border-t border-line">
                  <td className="py-2 pr-3">{t.name}</td>
                  <td className="py-2 pr-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: unitColor(colors, t.unit) }} />
                      {t.unit ?? '–'}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-1" aria-label={`Asked in ${t.years.join(', ')}`}>
                      {years.map((y) => (
                        <span
                          key={y}
                          title={`${y}: ${t.years.includes(y) ? 'asked' : 'not asked'}`}
                          className={`inline-block h-3.5 w-3.5 rounded-sm ${t.years.includes(y) ? 'bg-accent' : 'border border-line bg-surface-2'}`}
                        />
                      ))}
                      <span className="ml-1 text-ink-2">{t.yearCount}/{years.length}</span>
                    </div>
                  </td>
                  <td className="py-2 pr-3 text-right">{t.marks}</td>
                  <td className="py-2 text-right">{t.questionCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Papers used">
        <div className="flex flex-wrap gap-2">
          {data.papers.map((p) => (
            <Badge key={p._id} tone={p.isSample ? 'warning' : 'neutral'}>
              {p.year} {p.session} · {p.questionCount} Q{p.isSample ? ' · Sample' : ''}
            </Badge>
          ))}
        </div>
      </Card>
    </div>
  );
}

/** Y-axis label for topic names: one line, long names shortened (full name is in the tooltip). */
function TopicTick({ x, y, payload, fill, maxChars }) {
  const name = payload.value.length > maxChars ? payload.value.slice(0, maxChars - 1) + '…' : payload.value;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill={fill} fontSize={12}>
      <title>{payload.value}</title>
      {name}
    </text>
  );
}

/** true when the screen is phone-sized (updates on resize). */
function useNarrow() {
  const query = '(max-width: 640px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setNarrow(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return narrow;
}

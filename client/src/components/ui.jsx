/**
 * Small shared UI pieces used on every page.
 */

/** White card with a title. */
export function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-ink-2">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Red box for errors. Shows the message and a hint (what to do next). */
export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-xl border border-critical/40 bg-critical-bg p-4">
      <p className="font-medium">
        <span aria-hidden="true">⚠️ </span>
        {error.message}
      </p>
      {error.hint && <p className="mt-1 text-sm text-ink-2">{error.hint}</p>}
      {onRetry && (
        <button onClick={onRetry} className="mt-3 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm hover:bg-surface-2">
          Try again
        </button>
      )}
    </div>
  );
}

export function Loader({ text = 'Loading…' }) {
  return (
    <div className="flex items-center gap-3 py-10 text-ink-2" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-accent" />
      {text}
    </div>
  );
}

/** Yellow banner shown whenever sample (seed) data is on screen. */
export function SampleBanner({ show }) {
  if (!show) return null;
  return (
    <div className="rounded-xl border border-warning/50 bg-warning-bg px-4 py-3 text-sm">
      <strong>Sample data:</strong> some papers here are made-up practice papers from the seed script. They are{' '}
      <strong>not real AKTU papers</strong>. Upload real papers for real results.
    </div>
  );
}

/** Small label like "Sample" or "AI tagged". */
export function Badge({ children, tone = 'neutral', title }) {
  const tones = {
    neutral: 'bg-surface-2 text-ink-2',
    accent: 'bg-accent/15 text-accent-ink',
    good: 'bg-good-bg text-good-ink',
    warning: 'bg-warning-bg text-ink',
    critical: 'bg-critical-bg text-ink',
  };
  return (
    <span title={title} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Big number tile. */
export function Stat({ label, value, note }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface p-4">
      <p className="text-sm text-ink-2">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

/** Empty state with a call to action. */
export function Empty({ title, children }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center">
      <p className="font-medium">{title}</p>
      <div className="mt-2 text-sm text-ink-2">{children}</div>
    </div>
  );
}

/** Shared tooltip box for Recharts charts. */
export function ChartTooltip({ active, payload, label, render }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-lg">{render(payload, label)}</div>
  );
}

/** Notice text used on the guide and backtest pages. */
export const DISCLAIMER =
  'This shows important topics and likely questions based on past papers. It is a study aid, not a guarantee of what will be asked. Always cover the full syllabus.';

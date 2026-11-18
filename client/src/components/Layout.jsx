/**
 * Page frame: top bar (logo, nav, subject picker, mode badge) + content.
 */
import { NavLink, Outlet } from 'react-router-dom';
import { useSubject } from '../SubjectContext';
import { Badge } from './ui';

const links = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/backtest', label: 'Backtest' },
  { to: '/guide', label: 'Topics Guide' },
  { to: '/upload', label: 'Upload' },
];

export default function Layout() {
  const { status, statusError, subjects, subject, setSubject } = useSubject();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 font-semibold">
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            PaperPulse
          </NavLink>

          {status && !status.aiEnabled && (
            <Badge tone="warning" title="No Anthropic API key found. Questions are tagged with simple keyword matching.">
              Demo mode
            </Badge>
          )}
          {status?.aiEnabled && <Badge tone="accent">AI on</Badge>}

          {/* Subject picker */}
          {subjects.length > 0 && subject && (
            <label className="ml-auto flex min-w-0 items-center gap-2 text-sm">
              <span className="text-ink-2 max-sm:sr-only">Subject</span>
              <select
                className="min-w-0 max-w-[60vw] rounded-lg border border-line bg-surface px-2 py-1.5 sm:max-w-xs"
                value={`${subject.university}::${subject.subjectCode}`}
                onChange={(e) => setSubject(subjects.find((s) => `${s.university}::${s.subjectCode}` === e.target.value))}
              >
                {subjects.map((s) => (
                  <option key={`${s.university}::${s.subjectCode}`} value={`${s.university}::${s.subjectCode}`}>
                    {s.university} · {s.subjectCode} {s.subjectName}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2" aria-label="Main">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-accent/15 font-medium text-accent-ink' : 'text-ink-2 hover:bg-surface-2'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Problems that affect every page */}
      <div className="mx-auto max-w-6xl space-y-2 px-4 pt-4 empty:hidden">
        {statusError && (
          <p className="rounded-xl border border-critical/40 bg-critical-bg px-4 py-3 text-sm">
            ⚠️ {statusError.message} {statusError.hint}
          </p>
        )}
        {status && !status.db && (
          <p className="rounded-xl border border-critical/40 bg-critical-bg px-4 py-3 text-sm">
            ⚠️ <strong>Database is not connected.</strong> Check MONGODB_URI in server/.env and restart the server.
          </p>
        )}
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-muted">
        PaperPulse shows important topics and likely questions from past papers. It is a study aid, not a guarantee.
      </footer>
    </div>
  );
}

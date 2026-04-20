import { NavLink } from 'react-router-dom';

function navClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive
      ? 'bg-[var(--brand)]/15 text-[var(--brand)]'
      : 'text-[var(--text-soft)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]'
  }`;
}

export default function Navbar({ wsConnected, darkMode, onToggleTheme }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg-panel)]/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-3 p-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-sm font-bold text-white">
            FM
          </div>
          <div>
            <p className="font-display text-lg font-bold leading-5">FlowMaster</p>
            <p className="text-xs text-[var(--text-soft)]">Enterprise-grade batch job orchestration</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg-muted)] p-1">
          <NavLink to="/" className={navClass}>
            Dashboard
          </NavLink>
          <NavLink to="/jobs" className={navClass}>
            Jobs
          </NavLink>
          <NavLink to="/metrics" className={navClass}>
            Metrics
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              wsConnected
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            {wsConnected ? 'Live updates' : 'WebSocket offline'}
          </span>

          <button
            onClick={onToggleTheme}
            className="rounded-xl border border-[var(--line)] bg-[var(--bg-panel)] px-3 py-2 text-sm font-semibold hover:bg-[var(--bg-muted)]"
            type="button"
          >
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>
    </header>
  );
}

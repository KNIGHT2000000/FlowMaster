import StatusBadge from './StatusBadge';

function fmtDate(v) {
  if (!v) return '-';
  return new Date(v).toLocaleString();
}

export default function JobLogDrawer({ open, logs, selectedJob, onClose }) {
  return (
    <aside
      className={`fixed right-0 top-0 z-40 h-screen w-full max-w-xl border-l border-[var(--line)] bg-[var(--bg-panel)] p-4 shadow-2xl transition-transform duration-300 ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-bold">Execution Logs</h3>
          <p className="text-sm text-[var(--text-soft)]">{selectedJob?.name || 'No job selected'}</p>
        </div>
        <button onClick={onClose} className="rounded-md bg-[var(--bg-muted)] px-3 py-1.5 text-sm font-semibold">
          Close
        </button>
      </div>

      <div className="max-h-[calc(100vh-90px)] space-y-3 overflow-y-auto pr-1">
        {logs.map((log) => (
          <article key={log.id} className="rounded-xl border border-[var(--line)] bg-[var(--bg-muted)] p-3 text-sm">
            <div className="mb-2 flex items-center justify-between">
              <StatusBadge status={log.status} />
              <span className="text-xs text-[var(--text-soft)]">Attempt {log.attemptNumber}</span>
            </div>
            <p className="text-xs text-[var(--text-soft)]">Started: {fmtDate(log.startedAt)}</p>
            <p className="text-xs text-[var(--text-soft)]">Completed: {fmtDate(log.completedAt)}</p>
            <p className="mb-2 text-xs text-[var(--text-soft)]">Duration: {log.durationMs ? `${log.durationMs} ms` : '-'}</p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-3 text-xs text-slate-200">
              {log.logOutput || 'No output'}
            </pre>
          </article>
        ))}
        {logs.length === 0 && <p className="text-sm text-[var(--text-soft)]">No logs available.</p>}
      </div>
    </aside>
  );
}

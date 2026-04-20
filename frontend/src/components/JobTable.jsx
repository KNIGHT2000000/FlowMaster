import { useMemo, useState } from 'react';
import { jobApi } from '../api/jobApi';
import StatusBadge from './StatusBadge';

const statusOptions = ['ALL', 'RUNNING', 'FAILED', 'SUCCESS', 'PAUSED', 'IDLE', 'WAITING', 'RETRYING'];

function fmtDate(v) {
  if (!v) return '-';
  return new Date(v).toLocaleString();
}

export default function JobTable({ jobs, onRefresh, onViewLogs }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || j.name.toLowerCase().includes(q) || (j.jobGroup || '').toLowerCase().includes(q);
      const matchesStatus = status === 'ALL' || j.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [jobs, query, status]);

  async function runNow(job) {
    setBusyId(job.id);
    try {
      await jobApi.trigger(job.id);
      await onRefresh?.();
    } finally {
      setBusyId(null);
    }
  }

  async function togglePause(job) {
    setBusyId(job.id);
    try {
      if (job.status === 'PAUSED' || !job.active) {
        await jobApi.resume(job.id);
      } else {
        await jobApi.pause(job.id);
      }
      await onRefresh?.();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card-panel animate-rise">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h3 className="font-display text-lg font-bold">Jobs</h3>

        <div className="flex flex-col gap-2 md:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by job or group"
            className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-400"
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2 text-sm"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] text-left text-[var(--text-soft)]">
              <th className="pb-2">Name</th>
              <th className="pb-2">Group</th>
              <th className="pb-2">Owner</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Last Run</th>
              <th className="pb-2">Duration</th>
              <th className="pb-2">Retries</th>
              <th className="pb-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((job) => (
              <tr key={job.id} className="border-b border-[var(--line)]/60">
                <td className="py-3 font-semibold">{job.name}</td>
                <td className="py-3">{job.jobGroup || '-'}</td>
                <td className="py-3">{job.owner || '-'}</td>
                <td className="py-3">
                  <StatusBadge status={job.status} />
                </td>
                <td className="py-3">{fmtDate(job.lastRunAt)}</td>
                <td className="py-3">{job.lastDurationMs ? `${job.lastDurationMs} ms` : '-'}</td>
                <td className="py-3">
                  {job.retryCount}/{job.maxRetries}
                </td>
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <button
                      disabled={busyId === job.id}
                      onClick={() => runNow(job)}
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Run Now
                    </button>
                    <button
                      disabled={busyId === job.id}
                      onClick={() => togglePause(job)}
                      className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {job.status === 'PAUSED' || !job.active ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      onClick={() => onViewLogs?.(job)}
                      className="rounded-md bg-slate-700 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      View Logs
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

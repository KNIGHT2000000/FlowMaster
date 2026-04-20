import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function rateClass(rate) {
  if (rate > 90) return 'text-emerald-600 dark:text-emerald-300';
  if (rate > 70) return 'text-amber-600 dark:text-amber-300';
  return 'text-rose-600 dark:text-rose-300';
}

export default function MetricsPanel({ summary, history, loading }) {
  if (loading) {
    return (
      <section className="grid grid-cols-1 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card-panel h-[92px] animate-pulse bg-[var(--bg-muted)]" />
        ))}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <article className="card-panel">
          <p className="text-sm text-[var(--text-soft)]">Total Jobs</p>
          <p className="metric-number mt-1 text-3xl font-bold">{summary?.totalJobs ?? 0}</p>
        </article>
        <article className="card-panel">
          <p className="text-sm text-[var(--text-soft)]">Success Rate</p>
          <p className={`metric-number mt-1 text-3xl font-bold ${rateClass(summary?.successRate ?? 0)}`}>
            {(summary?.successRate ?? 0).toFixed(1)}%
          </p>
        </article>
        <article className="card-panel">
          <p className="text-sm text-[var(--text-soft)]">Avg Duration</p>
          <p className="metric-number mt-1 text-3xl font-bold">{summary?.avgDurationMs ?? 0} ms</p>
        </article>
        <article className="card-panel">
          <p className="text-sm text-[var(--text-soft)]">Failed Today</p>
          <p className="metric-number mt-1 text-3xl font-bold text-rose-600 dark:text-rose-300">
            {summary?.failedToday ?? 0}
          </p>
        </article>
      </div>

      <article className="card-panel h-[280px]">
        <h3 className="mb-2 font-display text-lg font-bold">24h Execution Timeline</h3>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history || []}>
            <defs>
              <linearGradient id="flowmaster" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0f7f7f" stopOpacity={0.9} />
                <stop offset="95%" stopColor="#0f7f7f" stopOpacity={0.15} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#7f95b333" />
            <XAxis dataKey="time" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Area type="monotone" dataKey="completed" stroke="#0f7f7f" fill="url(#flowmaster)" />
          </AreaChart>
        </ResponsiveContainer>
      </article>
    </section>
  );
}

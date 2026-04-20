import { useEffect, useMemo, useState } from 'react';
import { dagApi, jobApi, metricsApi } from '../api/jobApi';
import DagCanvas from '../components/DagCanvas';
import JobLogDrawer from '../components/JobLogDrawer';
import JobTable from '../components/JobTable';
import MetricsPanel from '../components/MetricsPanel';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard({ jobs, loading, error, onRefresh }) {
  const [dagData, setDagData] = useState({ nodes: [], edges: [] });
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [activeJob, setActiveJob] = useState(null);
  const [drawerLogs, setDrawerLogs] = useState([]);
  const [runningPipeline, setRunningPipeline] = useState(false);

  async function refreshDashboardData() {
    try {
      const [dag, metricsSummary, metricsHistory, logs] = await Promise.all([
        dagApi.getGraph(),
        metricsApi.getSummary(),
        metricsApi.getHistory(),
        jobApi.getRecentLogs()
      ]);
      setDagData(dag);
      setSummary(metricsSummary);
      setHistory(metricsHistory);
      setRecentLogs(logs);
    } finally {
      setMetricsLoading(false);
    }
  }

  useEffect(() => {
    refreshDashboardData();
    const id = setInterval(refreshDashboardData, 7000);
    return () => clearInterval(id);
  }, [jobs]);

  const topFeed = useMemo(() => recentLogs.slice(0, 10), [recentLogs]);

  async function handleRunFullPipeline() {
    setRunningPipeline(true);
    try {
      await jobApi.runFullPipeline();
      await onRefresh?.();
      await refreshDashboardData();
    } finally {
      setRunningPipeline(false);
    }
  }

  async function handleViewLogs(job) {
    setActiveJob(job);
    const logs = await jobApi.getLogs(job.id);
    setDrawerLogs(logs);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="card-panel border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-900/30 dark:text-rose-200">
          API error: {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">Control-M Style Dashboard</h2>
        <button
          type="button"
          onClick={handleRunFullPipeline}
          disabled={runningPipeline}
          className="rounded-xl bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white shadow-glow disabled:opacity-60"
        >
          {runningPipeline ? 'Starting Pipeline...' : 'Run Full Pipeline'}
        </button>
      </div>

      <MetricsPanel summary={summary} history={history} loading={metricsLoading} />

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-10">
        <div className="lg:col-span-7">
          <DagCanvas dagData={dagData} onNodeClick={(node) => setActiveJob({ name: node.id })} />
        </div>
        <aside className="card-panel lg:col-span-3">
          <h3 className="mb-3 font-display text-lg font-bold">Live Execution Feed</h3>
          <div className="space-y-2">
            {topFeed.map((log) => (
              <div key={log.id} className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] p-2.5 text-xs">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-semibold">{log.jobName}</span>
                  <StatusBadge status={log.status} />
                </div>
                <p className="text-[var(--text-soft)]">{new Date(log.startedAt).toLocaleString()}</p>
              </div>
            ))}
            {topFeed.length === 0 && <p className="text-sm text-[var(--text-soft)]">No executions in feed yet.</p>}
          </div>
        </aside>
      </section>

      {loading && jobs.length === 0 ? (
        <div className="card-panel flex min-h-40 items-center justify-center text-sm text-[var(--text-soft)]">
          Loading jobs...
        </div>
      ) : (
        <JobTable jobs={jobs} onRefresh={onRefresh} onViewLogs={handleViewLogs} />
      )}

      <JobLogDrawer
        open={Boolean(activeJob)}
        logs={drawerLogs}
        selectedJob={activeJob}
        onClose={() => {
          setActiveJob(null);
          setDrawerLogs([]);
        }}
      />
    </div>
  );
}

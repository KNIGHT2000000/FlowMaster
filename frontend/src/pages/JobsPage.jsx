import { useState } from 'react';
import { jobApi } from '../api/jobApi';
import JclUploader from '../components/JclUploader';
import JobForm from '../components/JobForm';
import JobLogDrawer from '../components/JobLogDrawer';
import JobTable from '../components/JobTable';

export default function JobsPage({ jobs, loading, error, onRefresh }) {
  const [editingJob, setEditingJob] = useState(null);
  const [drawerJob, setDrawerJob] = useState(null);
  const [drawerLogs, setDrawerLogs] = useState([]);

  async function handleViewLogs(job) {
    setDrawerJob(job);
    const logs = await jobApi.getLogs(job.id);
    setDrawerLogs(logs);
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold">Jobs Management</h2>

      {error && (
        <div className="card-panel border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-900/30 dark:text-rose-200">
          API error: {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <JobForm
            jobs={jobs}
            editingJob={editingJob}
            onSaved={async () => {
              setEditingJob(null);
              await onRefresh?.();
            }}
            onCancel={() => setEditingJob(null)}
          />
        </div>
        <div>
          <JclUploader onImported={onRefresh} />
        </div>
      </div>

      {loading && jobs.length === 0 ? (
        <div className="card-panel flex min-h-40 items-center justify-center text-sm text-[var(--text-soft)]">
          Loading jobs...
        </div>
      ) : (
        <JobTable
          jobs={jobs}
          onRefresh={onRefresh}
          onViewLogs={handleViewLogs}
        />
      )}

      <JobLogDrawer
        open={Boolean(drawerJob)}
        logs={drawerLogs}
        selectedJob={drawerJob}
        onClose={() => {
          setDrawerJob(null);
          setDrawerLogs([]);
        }}
      />
    </div>
  );
}

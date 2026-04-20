import { useState } from 'react';
import { jobApi } from '../api/jobApi';

const initial = {
  name: '',
  description: '',
  cronExpression: '0 0 2 * * ?',
  command: '',
  dependencies: '',
  maxRetries: 3,
  priority: 5,
  jobGroup: 'DEMO',
  owner: 'ops-team'
};

export default function JobForm({ jobs, editingJob, onSaved, onCancel }) {
  const [form, setForm] = useState(
    editingJob
      ? {
          ...editingJob,
          dependencies: (editingJob.dependencies || []).join(', ')
        }
      : initial
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function onChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      ...form,
      maxRetries: Number(form.maxRetries || 3),
      priority: Number(form.priority || 5),
      dependencies: form.dependencies
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean)
    };

    try {
      if (editingJob?.id) {
        await jobApi.update(editingJob.id, payload);
      } else {
        await jobApi.create(payload);
      }
      onSaved?.();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to save job');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card-panel grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="md:col-span-2 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">{editingJob ? 'Edit Job' : 'Create Job'}</h3>
        {editingJob && (
          <button type="button" onClick={onCancel} className="text-sm text-[var(--text-soft)] underline">
            Cancel edit
          </button>
        )}
      </div>

      {error && (
        <div className="md:col-span-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-900/30 dark:text-rose-200">
          {error}
        </div>
      )}

      <input name="name" value={form.name} onChange={onChange} required placeholder="Job name" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2" />
      <input name="jobGroup" value={form.jobGroup} onChange={onChange} placeholder="Group" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2" />
      <input name="owner" value={form.owner} onChange={onChange} placeholder="Owner" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2" />
      <input name="cronExpression" value={form.cronExpression} onChange={onChange} placeholder="Cron expression" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2" />
      <input name="command" value={form.command} onChange={onChange} placeholder="Command" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2 md:col-span-2" />
      <input name="dependencies" value={form.dependencies} onChange={onChange} placeholder="Dependencies (comma-separated job names)" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2 md:col-span-2" list="known-jobs" />
      <datalist id="known-jobs">
        {jobs.map((j) => (
          <option key={j.id} value={j.name} />
        ))}
      </datalist>
      <textarea name="description" value={form.description || ''} onChange={onChange} placeholder="Description" className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2 md:col-span-2" rows={2} />
      <input name="maxRetries" type="number" min={1} max={10} value={form.maxRetries} onChange={onChange} className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2" />
      <input name="priority" type="number" min={1} max={10} value={form.priority} onChange={onChange} className="rounded-lg border border-[var(--line)] bg-[var(--bg-muted)] px-3 py-2" />

      <div className="md:col-span-2 flex justify-end">
        <button
          disabled={saving}
          className="rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          type="submit"
        >
          {saving ? 'Saving...' : editingJob ? 'Update Job' : 'Create Job'}
        </button>
      </div>
    </form>
  );
}

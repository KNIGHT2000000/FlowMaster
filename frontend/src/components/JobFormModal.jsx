import React, { useState, useEffect } from 'react';
import { jobApi } from '../api/jobApi';

export default function JobFormModal({ job, onClose, onSaved }) {
  const isEdit = !!job;
  const [form, setForm] = useState({
    name: '', description: '', cronExpression: '', command: '',
    dependencies: '', maxRetries: 3, priority: 5, jobGroup: '', owner: ''
  });

  useEffect(() => {
    if (job) {
      setForm({
        name: job.name || '',
        description: job.description || '',
        cronExpression: job.cronExpression || '',
        command: job.command || '',
        dependencies: (job.dependencies || []).join(', '),
        maxRetries: job.maxRetries || 3,
        priority: job.priority || 5,
        jobGroup: job.jobGroup || '',
        owner: job.owner || ''
      });
    }
  }, [job]);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      dependencies: form.dependencies
        ? form.dependencies.split(',').map(s => s.trim()).filter(Boolean)
        : [],
      maxRetries: parseInt(form.maxRetries),
      priority: parseInt(form.priority)
    };

    try {
      if (isEdit) {
        await jobApi.update(job.id, payload);
      } else {
        await jobApi.create(payload);
      }
      onSaved();
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
        <div className="modal-header">
          <h2>{isEdit ? '✏️ Edit Job' : '⚡ Create New Job'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Job Name *</label>
                <input
                  className="form-input" required id="input-job-name"
                  value={form.name} onChange={e => handleChange('name', e.target.value)}
                  placeholder="e.g. ETL_EXTRACT"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Group</label>
                <input
                  className="form-input" id="input-job-group"
                  value={form.jobGroup} onChange={e => handleChange('jobGroup', e.target.value)}
                  placeholder="e.g. BANKING_ETL"
                />
              </div>
              <div className="form-group full-width">
                <label className="form-label">Description</label>
                <input
                  className="form-input" id="input-job-desc"
                  value={form.description} onChange={e => handleChange('description', e.target.value)}
                  placeholder="What does this job do?"
                />
              </div>
              <div className="form-group full-width">
                <label className="form-label">Command</label>
                <input
                  className="form-input" id="input-job-command"
                  value={form.command} onChange={e => handleChange('command', e.target.value)}
                  placeholder="e.g. DSNUPROC EXTRACT --DB=PROD_DB2"
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Cron Expression</label>
                <input
                  className="form-input" id="input-job-cron"
                  value={form.cronExpression} onChange={e => handleChange('cronExpression', e.target.value)}
                  placeholder="0 0 2 * * ?"
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input
                  className="form-input" id="input-job-owner"
                  value={form.owner} onChange={e => handleChange('owner', e.target.value)}
                  placeholder="e.g. etl-team"
                />
              </div>
              <div className="form-group full-width">
                <label className="form-label">Dependencies (comma-separated job names)</label>
                <input
                  className="form-input" id="input-job-deps"
                  value={form.dependencies} onChange={e => handleChange('dependencies', e.target.value)}
                  placeholder="e.g. DB2_EXTRACT, VSAM_LOAD"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Retries</label>
                <input
                  className="form-input" type="number" min="0" max="10"
                  value={form.maxRetries} onChange={e => handleChange('maxRetries', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1–10)</label>
                <input
                  className="form-input" type="number" min="1" max="10"
                  value={form.priority} onChange={e => handleChange('priority', e.target.value)}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" id="btn-save-job">
                {isEdit ? 'Save Changes' : 'Create Job'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

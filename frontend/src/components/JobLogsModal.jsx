import React, { useState, useEffect } from 'react';
import { jobApi } from '../api/jobApi';

export default function JobLogsModal({ job, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (job) {
      setLoading(true);
      jobApi.getLogs(job.id)
        .then(data => setLogs(data || []))
        .catch(e => console.error(e))
        .finally(() => setLoading(false));
    }
  }, [job]);

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  const formatDuration = (ms) => {
    if (!ms) return '—';
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📋 Execution Logs — {job.name}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div className="page-loading">
              <div className="spinner" />
              <span>Loading logs...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <div className="empty-state-text">No execution logs yet. Trigger the job to generate logs.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {logs.map((log, idx) => (
                <div className="log-entry" key={log.id || idx}>
                  <div className="log-entry-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`status-badge ${log.status}`}>{log.status}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Attempt #{log.attemptNumber}
                      </span>
                    </div>
                    <div className="log-entry-meta">
                      <span>⏱ {formatDuration(log.durationMs)}</span>
                      <span>📡 {log.triggeredBy}</span>
                      <span>🕐 {formatDate(log.startedAt)}</span>
                    </div>
                  </div>
                  {log.logOutput && (
                    <div className="log-output">{log.logOutput}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

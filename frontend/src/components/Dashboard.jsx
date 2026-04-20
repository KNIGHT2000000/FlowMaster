import React, { useState, useEffect } from 'react';
import { jobApi } from '../api/jobApi';
import { useMetrics, useInterval } from '../hooks/useJobs';

export default function Dashboard({ jobs = [], onNavigate }) {
  const { metrics, loading: metricsLoading, refetch: refetchMetrics } = useMetrics();
  useInterval(refetchMetrics, 10000);

  const runningJobs = jobs.filter(j => j.status === 'RUNNING');
  const failedJobs = jobs.filter(j => j.status === 'FAILED');
  const idleJobs = jobs.filter(j => j.status === 'IDLE');
  const successJobs = jobs.filter(j => j.status === 'SUCCESS');

  const handleRunPipeline = async () => {
    try {
      await jobApi.runPipeline();
    } catch (e) {
      console.error('Pipeline run error:', e);
    }
  };

  // Build mini activity feed from jobs
  const recentActivity = [...jobs]
    .filter(j => j.lastRunAt)
    .sort((a, b) => new Date(b.lastRunAt) - new Date(a.lastRunAt))
    .slice(0, 8);

  const getStatusColor = (status) => {
    const colors = {
      SUCCESS: '#10b981', RUNNING: '#3b82f6', FAILED: '#ef4444',
      IDLE: '#94a3b8', RETRYING: '#f59e0b', PAUSED: '#a855f7', WAITING: '#06b6d4'
    };
    return colors[status] || '#94a3b8';
  };

  const formatDuration = (ms) => {
    if (!ms) return '—';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div>
      {/* Header */}
      <div className="section-header">
        <div>
          <h1 className="section-title" style={{ fontSize: '1.5rem' }}>Control Center</h1>
          <div className="section-subtitle">Real-time overview of your job orchestration pipeline</div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-primary" id="btn-run-pipeline" onClick={handleRunPipeline}>
            🚀 Run Full Pipeline
          </button>
          <button className="btn btn-ghost" onClick={() => onNavigate('jobs')}>
            View All Jobs →
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card cyan">
          <div className="stat-card-header">
            <span className="stat-card-label">Total Jobs</span>
            <div className="stat-card-icon">⚡</div>
          </div>
          <div className="stat-card-value">{jobs.length}</div>
          <div className="stat-card-sub">{runningJobs.length} currently running</div>
        </div>

        <div className="stat-card green">
          <div className="stat-card-header">
            <span className="stat-card-label">Success Rate</span>
            <div className="stat-card-icon">✓</div>
          </div>
          <div className="stat-card-value">
            {metrics ? `${metrics.successRate.toFixed(1)}%` : '—'}
          </div>
          <div className="stat-card-sub">Last 24 hours</div>
        </div>

        <div className="stat-card amber">
          <div className="stat-card-header">
            <span className="stat-card-label">Avg Duration</span>
            <div className="stat-card-icon">⏱</div>
          </div>
          <div className="stat-card-value">
            {metrics ? formatDuration(metrics.avgDurationMs) : '—'}
          </div>
          <div className="stat-card-sub">Per job execution</div>
        </div>

        <div className="stat-card red">
          <div className="stat-card-header">
            <span className="stat-card-label">Failed Today</span>
            <div className="stat-card-icon">✕</div>
          </div>
          <div className="stat-card-value">{metrics ? metrics.failedToday : '—'}</div>
          <div className="stat-card-sub">{failedJobs.length} jobs in failed state</div>
        </div>
      </div>

      {/* Two Column: Status Breakdown + Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '28px' }}>
        {/* Job Status Breakdown */}
        <div className="card">
          <div className="section-header" style={{ marginBottom: '16px' }}>
            <span className="section-title">Job Status Breakdown</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { label: 'Running', count: runningJobs.length, color: '#3b82f6', total: jobs.length },
              { label: 'Success', count: successJobs.length, color: '#10b981', total: jobs.length },
              { label: 'Failed', count: failedJobs.length, color: '#ef4444', total: jobs.length },
              { label: 'Idle', count: idleJobs.length, color: '#94a3b8', total: jobs.length },
            ].map(item => (
              <div key={item.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: '600', color: item.color }}>{item.count}</span>
                </div>
                <div style={{
                  height: '6px', background: 'var(--bg-elevated)', borderRadius: '3px', overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%', width: `${item.total > 0 ? (item.count / item.total * 100) : 0}%`,
                    background: item.color, borderRadius: '3px',
                    transition: 'width 0.5s ease'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="card">
          <div className="section-header" style={{ marginBottom: '16px' }}>
            <span className="section-title">Recent Activity</span>
          </div>
          {recentActivity.length > 0 ? (
            <div className="activity-feed">
              {recentActivity.map(job => (
                <div className="activity-item" key={job.id}>
                  <div className="activity-dot" style={{ background: getStatusColor(job.status) }} />
                  <div className="activity-text">
                    <strong>{job.name}</strong> → {job.status}
                    {job.lastDurationMs ? ` (${formatDuration(job.lastDurationMs)})` : ''}
                  </div>
                  <span className="activity-time">{timeAgo(job.lastRunAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '30px' }}>
              <div className="empty-state-icon">📋</div>
              <div className="empty-state-text">No recent activity. Run the pipeline to get started.</div>
            </div>
          )}
        </div>
      </div>

      {/* Throughput Chart */}
      {metrics && metrics.history && (
        <div className="chart-container">
          <div className="section-header" style={{ marginBottom: '16px' }}>
            <span className="section-title">Hourly Throughput (24h)</span>
            <span className="section-subtitle">Successful completions per hour</span>
          </div>
          <div className="chart-bar-group">
            {metrics.history.map((point, idx) => {
              const maxVal = Math.max(...metrics.history.map(p => p.completed), 1);
              const heightPct = (point.completed / maxVal) * 100;
              return (
                <div
                  key={idx}
                  className="chart-bar"
                  style={{ height: `${Math.max(heightPct, 2)}%` }}
                >
                  <div className="chart-bar-tooltip">{point.time}: {point.completed} jobs</div>
                </div>
              );
            })}
          </div>
          <div className="chart-labels">
            {metrics.history.map((point, idx) => (
              <span key={idx} className="chart-label">
                {idx % 3 === 0 ? point.time : ''}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

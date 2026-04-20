import React from 'react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'jobs',      label: 'Jobs',      icon: '⚡' },
  { id: 'dag',       label: 'DAG View',  icon: '🔗' },
  { id: 'metrics',   label: 'Metrics',   icon: '📈' },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar" id="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">FM</div>
        <div className="sidebar-logo-text">
          <span>FlowMaster</span>
          <span>Job Orchestrator</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(item => (
          <div
            key={item.id}
            id={`nav-${item.id}`}
            className={`sidebar-nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && onNavigate(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-nav-item" style={{ cursor: 'default', opacity: 0.5 }}>
          <span className="nav-icon">🏢</span>
          <span style={{ fontSize: '0.78rem' }}>Enterprise v1.0</span>
        </div>
      </div>
    </aside>
  );
}

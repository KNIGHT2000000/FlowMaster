import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import { useJobs } from './hooks/useJobs';
import { useWebSocket } from './hooks/useWebSocket';
import Dashboard from './pages/Dashboard';
import JobsPage from './pages/JobsPage';
import MetricsPage from './pages/MetricsPage';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('fm-theme') === 'dark');
  const { jobs, loading, error, refetch, upsertJob } = useJobs();

  const [wsConnected, setWsConnected] = useState(false);
  useWebSocket(
    (job) => upsertJob(job),
    () => setWsConnected(true),
    () => setWsConnected(false)
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('fm-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('fm-theme', 'light');
    }
  }, [darkMode]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)]">
      <Navbar
        wsConnected={wsConnected}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((s) => !s)}
      />

      <main className="mx-auto w-full max-w-[1400px] p-4 md:p-6 lg:p-8">
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                jobs={jobs}
                loading={loading}
                error={error}
                onRefresh={refetch}
              />
            }
          />
          <Route
            path="/jobs"
            element={
              <JobsPage
                jobs={jobs}
                loading={loading}
                error={error}
                onRefresh={refetch}
              />
            }
          />
          <Route path="/metrics" element={<MetricsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

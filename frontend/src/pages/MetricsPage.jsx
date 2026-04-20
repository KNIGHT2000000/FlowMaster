import { useEffect, useState } from 'react';
import { dagApi, metricsApi } from '../api/jobApi';
import MetricsPanel from '../components/MetricsPanel';

export default function MetricsPage() {
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [validation, setValidation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [summaryData, historyData, validationData] = await Promise.all([
          metricsApi.getSummary(),
          metricsApi.getHistory(),
          dagApi.validate()
        ]);
        setSummary(summaryData);
        setHistory(historyData);
        setValidation(validationData);
      } catch (err) {
        setError(err?.response?.data?.message || err?.message || 'Unable to load metrics');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold">Metrics & Validation</h2>

      {error && (
        <div className="card-panel border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-900/30 dark:text-rose-200">
          {error}
        </div>
      )}

      <MetricsPanel summary={summary} history={history} loading={loading} />

      <section className="card-panel">
        <h3 className="font-display text-lg font-bold">DAG Validation</h3>
        {validation && (
          <div className="mt-2 text-sm">
            <p className="font-semibold">Status: {validation.valid ? 'Valid' : 'Invalid'}</p>
            <p className="text-[var(--text-soft)]">{validation.message}</p>
            <p className="text-[var(--text-soft)]">Total jobs: {validation.totalJobs}</p>
          </div>
        )}
      </section>
    </div>
  );
}

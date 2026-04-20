import { useCallback, useEffect, useState } from 'react';
import { jobApi } from '../api/jobApi';

export function useJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refetch = useCallback(async () => {
    try {
      setLoading(true);
      const data = await jobApi.getAll();
      setJobs(data);
      setError('');
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'Unable to load jobs';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const upsertJob = useCallback((job) => {
    setJobs((prev) => {
      const index = prev.findIndex((j) => j.id === job.id || j.name === job.name);
      if (index === -1) {
        return [...prev, job];
      }

      const next = [...prev];
      next[index] = { ...next[index], ...job };
      return next;
    });
  }, []);

  return {
    jobs,
    setJobs,
    loading,
    error,
    refetch,
    upsertJob
  };
}

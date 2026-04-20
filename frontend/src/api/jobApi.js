import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000
});

export const jobApi = {
  getAll: async () => (await api.get('/jobs')).data,
  create: async (job) => (await api.post('/jobs', job)).data,
  update: async (id, job) => (await api.put(`/jobs/${id}`, job)).data,
  delete: async (id) => (await api.delete(`/jobs/${id}`)).data,
  trigger: async (id) => (await api.post(`/jobs/${id}/trigger`)).data,
  pause: async (id) => (await api.post(`/jobs/${id}/pause`)).data,
  resume: async (id) => (await api.post(`/jobs/${id}/resume`)).data,
  getLogs: async (id) => (await api.get(`/jobs/${id}/logs`)).data,
  getRecentLogs: async () => (await api.get('/jobs/logs/recent')).data,
  importJcl: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/jobs/import-jcl', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
  runGroup: async (group) => (await api.post(`/jobs/run-group/${group}`)).data,
  runFullPipeline: async () => (await api.post('/jobs/run-full-pipeline')).data
};

export const dagApi = {
  getGraph: async () => (await api.get('/dag/graph')).data,
  validate: async () => (await api.get('/dag/validate')).data
};

export const metricsApi = {
  getSummary: async () => (await api.get('/metrics/summary')).data,
  getHistory: async () => (await api.get('/metrics/history')).data
};

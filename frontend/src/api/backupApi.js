import apiClient from './axios';

export const backupApi = {
  getBackups: async () => {
    const res = await apiClient.get('/backups');
    return res.data;
  },
  createBackup: async () => {
    const res = await apiClient.post('/backups');
    return res.data;
  },
  getDownloadUrl: (backupId) => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
    return `${baseUrl}/backups/${backupId}/download`;
  },
  downloadBackup: async (backupId) => {
    try {
      const res = await apiClient.get(`/backups/${backupId}/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type: backupId.endsWith('.sql') ? 'application/sql' : 'application/octet-stream',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = backupId;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (err.response && err.response.data instanceof Blob) {
        const errText = await err.response.data.text();
        try {
          const errJson = JSON.parse(errText);
          err.message = errJson.detail || errJson.message || 'Backup download failed';
        } catch (e) {
          err.message = errText || 'Backup download failed';
        }
      }
      throw err;
    }
  },
  restoreBackup: async (backupId, confirm = true) => {
    const res = await apiClient.post(`/backups/${backupId}/restore`, { backup_id: backupId, confirm });
    return res.data;
  },
};

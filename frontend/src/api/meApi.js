import apiClient from './axios';

export const meApi = {
  getProfile: async () => {
    const res = await apiClient.get('/me/profile');
    return res.data;
  },
  getCalendar: async (year, month) => {
    const res = await apiClient.get('/me/attendance/calendar', {
      params: { year, month },
    });
    return res.data;
  },
  getRecords: async (params = {}) => {
    const res = await apiClient.get('/me/attendance/records', { params });
    return res.data;
  },
  getLeaves: async (params = {}) => {
    const res = await apiClient.get('/me/leaves', { params });
    return res.data;
  },
  applyLeave: async (data) => {
    const res = await apiClient.post('/me/leaves', data);
    return res.data;
  },
  getHolidays: async (year) => {
    const res = await apiClient.get('/me/holidays', {
      params: year ? { year } : {},
    });
    return res.data;
  },
};

import axios from "axios"

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000"

// JWT Bearer Token Injection Interceptor
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor for automatic token refresh
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // If 401 and not already retrying, and not the login endpoint itself
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url.includes("/api/auth/login") && !originalRequest.url.includes("/api/auth/refresh")) {
      
      if (isRefreshing) {
        return new Promise(function(resolve, reject) {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers['Authorization'] = 'Bearer ' + token;
          return axios(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem("refresh_token");
        if (!refreshToken) throw new Error("No refresh token available");
        
        const res = await axios.post(`${BASE}/api/auth/refresh`, { refresh_token: refreshToken });
        localStorage.setItem("token", res.data.access_token);
        localStorage.setItem("refresh_token", res.data.refresh_token);
        
        originalRequest.headers.Authorization = `Bearer ${res.data.access_token}`;
        
        processQueue(null, res.data.access_token);
        return axios(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.removeItem("token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth-expired"));
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
)

export const loginUser = (username, password) =>
  axios.post(`${BASE}/api/auth/login`, { username, password }).then(r => r.data)

export const logoutUser = () =>
  axios.post(`${BASE}/api/auth/logout`).then(r => r.data)

export const fetchCurrentUserMe = () =>
  axios.get(`${BASE}/api/auth/me`).then(r => r.data)

export const changePassword = (data) =>
  axios.post(`${BASE}/api/auth/change-password`, data).then(r => r.data)

// User Management (Admin Only)
export const fetchUsers = () => axios.get(`${BASE}/api/auth/users`).then(r => r.data)
export const createUser = (data) => axios.post(`${BASE}/api/auth/users`, data).then(r => r.data)
export const updateUserRole = (userId, role) => axios.put(`${BASE}/api/auth/users/${userId}/role`, { role }).then(r => r.data)
export const toggleUserStatus = (userId, is_active) => axios.put(`${BASE}/api/auth/users/${userId}/status`, { is_active }).then(r => r.data)
export const resetUserPasswordAdmin = (userId, new_password) => axios.put(`${BASE}/api/auth/users/${userId}/reset-password`, { new_password }).then(r => r.data)
export const deleteUser = (userId) => axios.delete(`${BASE}/api/auth/users/${userId}`).then(r => r.data)

export const fetchPlots = () => axios.get(`${BASE}/api/plots`).then(r => r.data)
export const fetchAssessments = () => axios.get(`${BASE}/api/assessments`).then(r => r.data)
export const createPlot = (data) => axios.post(`${BASE}/api/plots`, data).then(r => r.data)
export const runAssessment = (plotId, data) => axios.post(`${BASE}/api/assessments/${plotId}`, data).then(r => r.data)
export const createBatchAssessment = (data) => axios.post(`${BASE}/api/assessments/batch`, data).then(r => r.data)

export const runIrrigationAdvisory = (plotId, data) =>
  axios.post(`${BASE}/api/irrigation/${plotId}/advisory`, data).then(r => r.data)

export const fetchPlotAdvisories = (plotId) =>
  axios.get(`${BASE}/api/irrigation/${plotId}/advisories`).then(r => r.data)

export const fetchCriticalAlerts = () =>
  axios.get(`${BASE}/api/irrigation/advisories/alerts`).then(r => r.data)

export const registerFarmerContact = (plotId, data) =>
  axios.post(`${BASE}/api/irrigation/${plotId}/contact`, data).then(r => r.data)

export const fetchFarmerContact = (plotId) =>
  axios.get(`${BASE}/api/irrigation/${plotId}/contact`).then(r => r.data)

export const fetchActivities = () =>
  axios.get(`${BASE}/api/activity/`).then(r => r.data)

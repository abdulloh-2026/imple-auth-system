import axios from "axios";

const baseURL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const api = axios.create({
  baseURL,
  withCredentials: true
});

const TOKEN_STORAGE_KEY = "leximind_access_token";

let accessToken = typeof window !== "undefined"
  ? window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  : null;
let refreshHandler = null;
let refreshing = false;
let waiting = [];

export function setAccessToken(token) {
  accessToken = token;
  if (typeof window !== "undefined") {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
}

export function getAccessToken() {
  return accessToken;
}

export function setRefreshHandler(handler) {
  refreshHandler = handler;
}

function resolveWaiting(error, token = null) {
  waiting.forEach(({ resolve, reject }) => (error ? reject(error) : resolve(token)));
  waiting = [];
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url = original?.url || "";
    if (
      error.response?.status !== 401 ||
      original?._retry ||
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/register") ||
      url.includes("/api/auth/google") ||
      url.includes("/api/auth/refresh") ||
      url.includes("/api/auth/logout")
    ) {
      return Promise.reject(error);
    }

    if (refreshing) {
      return new Promise((resolve, reject) => {
        waiting.push({ resolve, reject });
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    refreshing = true;
    try {
      if (!refreshHandler) throw new Error("Refresh handler mavjud emas");
      const token = await refreshHandler();
      resolveWaiting(null, token);
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch (refreshError) {
      resolveWaiting(refreshError);
      setAccessToken(null);
      return Promise.reject(refreshError);
    } finally {
      refreshing = false;
    }
  }
);

export default api;

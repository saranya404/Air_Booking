import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";
const api = axios.create({ baseURL });

export function clearSession() {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  localStorage.removeItem("user");
}

// 1. Attach the access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 2. On 401, try once to get a new access token, then retry the request
let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall =
      original.url.includes("/auth/login/") || original.url.includes("/auth/token/refresh/");

    if (error.response?.status === 401 && !original._retry && !isAuthCall) {
      original._retry = true;
      const refresh = localStorage.getItem("refresh");

      if (refresh) {
        try {
          // plain axios (not `api`) so a failed refresh can't trigger this interceptor again
          refreshPromise =
            refreshPromise || axios.post(`${baseURL}/auth/token/refresh/`, { refresh });
          const { data } = await refreshPromise;
          localStorage.setItem("access", data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          // refresh token expired or invalid: fall through to logout
        } finally {
          refreshPromise = null;
        }
      }

      clearSession();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
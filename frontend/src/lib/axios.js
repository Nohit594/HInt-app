import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
});

// Module-level token getter — set by App.jsx as soon as Clerk loads
let _getToken = null;

export function setAuthTokenGetter(fn) {
  _getToken = fn;
}

// Attach bearer token on every request (no useEffect race condition)
axiosInstance.interceptors.request.use(async (config) => {
  if (_getToken) {
    const token = await _getToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return config;
});

export default axiosInstance;

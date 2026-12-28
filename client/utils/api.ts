import axios from "axios";
import { getApiUrl, USE_MOCKS } from "./config";
import { endSession } from "./session";
import { storage } from "./storage";

// Crear instancia de axios con configuración base
const api = axios.create({
  baseURL: getApiUrl(),
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

if (USE_MOCKS) {
  // Required here so production bundles leave the mocks out.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  api.defaults.adapter = require("@/mocks/adapter").mockAdapter;
}

// Interceptor para agregar token a las peticiones
api.interceptors.request.use(
  async (config) => {
    const token = await storage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Interceptor para manejar respuestas
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // A 401 on a request that carried a token means the session is over. Without
    // a token it is just a failed login.
    if (error.response?.status === 401 && error.config?.headers.Authorization) {
      await endSession();
    }
    return Promise.reject(error);
  },
);

export default api;

/**
 * Foresight — API Client
 * ========================
 * Axios instance with JWT interceptors and auto-refresh.
 */

import axios from "axios";
import { useAuthStore } from "@/store/auth";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

/* ── Request interceptor: attach JWT ─────────────────────────── */

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

/* ── Response interceptor: handle 401 ────────────────────────── */

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const url = error.config?.url || "";
    if (
      error.response?.status === 401 &&
      !url.includes("/auth/refresh") &&
      !url.includes("/auth/login") &&
      !url.includes("/auth/me") &&
      typeof window !== "undefined"
    ) {
      useAuthStore.getState().clearAuth();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

/* ── Typed API helpers ───────────────────────────────────────── */

export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),

  register: (email: string, password: string, username: string, full_name?: string) =>
    api.post("/auth/register", { email, password, username, full_name }),

  me: () => api.get("/auth/me"),

  refresh: () =>
    api.post("/auth/refresh"),

  logout: () =>
    api.post("/auth/logout"),
};

export const signalsApi = {
  list: (params?: { limit?: number; offset?: number; platform?: string }) =>
    api.get("/signals/", { params }),

  get: (id: string) => api.get(`/signals/${id}`),

  ingest: (data: { text: string; platform: string; author?: string; metadata?: Record<string, unknown> }) =>
    api.post("/signals/ingest", data),

  ingestBatch: (signals: Array<{ text: string; platform: string }>) =>
    api.post("/signals/ingest/batch", { signals }),
};

export const detectionsApi = {
  list: (params?: {
    limit?: number;
    offset?: number;
    stage?: string;
    min_confidence?: number;
    sort_by?: string;
  }) => api.get("/trends/", { params }),

  get: (id: string) => api.get(`/trends/${id}`),

  runPipeline: (windowHours?: number) =>
    api.post(`/trends/run-pipeline?window_hours=${windowHours || 24}`),

  stagesSummary: () => api.get("/trends/stages/summary"),

  getForecast: (id: string) => api.get(`/trends/${id}/forecast`),
  
  getPropagation: (id: string) => api.get(`/trends/${id}/propagation`),
  
  getAnomalies: (id: string) => api.get(`/trends/${id}/anomalies`),
  
  getComparison: (id: string) => api.get(`/trends/${id}/comparison`),
};

export const searchApi = {
  search: (query: string, limit?: number) =>
    api.get("/search/", { params: { q: query, limit } }),
};

import axios, { AxiosError } from "axios";

const TOKEN_KEY = "utm_documental_token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  timeout: 120_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("utm_documental_session");
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);

type ErrorPayload = { message?: string };

export const getApiError = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<ErrorPayload>(error)) {
    if (!error.response) return "No se pudo conectar con el servidor.";
    return error.response.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const authStorage = {
  tokenKey: TOKEN_KEY,
  sessionKey: "utm_documental_session",
};

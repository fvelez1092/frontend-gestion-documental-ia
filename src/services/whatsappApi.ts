import axios from "axios";
import { authStorage } from "./api";

export const whatsappApi = axios.create({
  baseURL: import.meta.env.VITE_WHATSAPP_API_URL || "http://localhost:5005",
  timeout: 30_000,
});

whatsappApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(authStorage.tokenKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

whatsappApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(authStorage.tokenKey)) {
      localStorage.removeItem(authStorage.tokenKey);
      localStorage.removeItem(authStorage.sessionKey);
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);

export const getWhatsAppError = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ error?: string; message?: string }>(error)) {
    if (!error.response) return "No se pudo conectar con el servicio de WhatsApp.";
    return error.response.data?.error || error.response.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

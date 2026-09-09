import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, authStorage, getApiError } from "../services/api";
import type { AuthSession, LoginResponse } from "../types/api";

type AuthContextValue = {
  session: AuthSession | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const storedSession = (): AuthSession | null => {
  if (!localStorage.getItem(authStorage.tokenKey)) return null;
  try {
    return JSON.parse(localStorage.getItem(authStorage.sessionKey) || "null");
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<AuthSession | null>(storedSession);

  const clearSession = useCallback(() => {
    localStorage.removeItem(authStorage.tokenKey);
    localStorage.removeItem(authStorage.sessionKey);
    setSession(null);
  }, []);

  useEffect(() => {
    window.addEventListener("auth:expired", clearSession);
    return () => window.removeEventListener("auth:expired", clearSession);
  }, [clearSession]);

  const login = useCallback(async (username: string, password: string) => {
    try {
      const response = await api.post<LoginResponse>("/auth/login", { username, password });
      const auth = response.data.data.auth;
      const nextSession: AuthSession = { username, role: auth.role };
      localStorage.setItem(authStorage.tokenKey, auth.access_token);
      localStorage.setItem(authStorage.sessionKey, JSON.stringify(nextSession));
      setSession(nextSession);
    } catch (error) {
      throw new Error(getApiError(error, "No se pudo iniciar sesión."));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.delete("/auth/logout");
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ session, isAuthenticated: Boolean(session), login, logout }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe utilizarse dentro de AuthProvider");
  return context;
};

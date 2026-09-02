import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { apiRequest } from "../api/client";
import type { User } from "../lib/types";

type AuthState = {
  token: string | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [user, setUser] = useState<User | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ data: { token: string; user: User } }>("/auth/signin", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    const t = data.data?.token;
    if (!t) throw new Error("Sign in failed");
    localStorage.setItem("token", t);
    setToken(t);
    if (data.data.user) setUser(data.data.user);
  }, []);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const data = await apiRequest<{ data: { token: string; user: User } }>("/auth/signup", {
      method: "POST",
      body: { username, email, password },
      auth: false,
    });
    const t = data.data?.token;
    if (!t) throw new Error("Sign up failed");
    localStorage.setItem("token", t);
    setToken(t);
    if (data.data.user) setUser(data.data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

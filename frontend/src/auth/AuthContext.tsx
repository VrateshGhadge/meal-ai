import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { apiRequest } from "../api/client";
import type { User } from "../lib/types";
import { PROMPT_DRAFT_KEY } from "../lib/format";

type AuthState = {
  token: string | null;
  userId: string | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

// Read the user's ID from the login token, because `user` is empty after a page refresh.
function userIdFromToken(token: string | null): string | null {
  try {
    const payload = token!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).id ?? null;
  } catch {
    return null;
  }
}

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
    sessionStorage.removeItem(PROMPT_DRAFT_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, userId: userIdFromToken(token), user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

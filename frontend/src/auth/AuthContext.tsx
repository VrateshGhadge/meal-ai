import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { apiRequest } from "../api/client";
import { clearSession, savedToken, savedUser, saveSession } from "./session";
import type { User } from "../lib/types";
import { PROMPT_DRAFT_KEY } from "../lib/format";

type AuthState = {
  token: string | null;
  userId: string | null;
  user: User | null;
  /** True after the user chose to log out, so they land on the home page instead of the sign-in page. */
  loggedOut: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

// Read the user's ID from the login token. `user` can be missing for people who signed in before it was saved.
function userIdFromToken(token: string | null): string | null {
  try {
    const payload = token!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).id ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(savedToken);
  const [user, setUser] = useState<User | null>(savedUser);
  const [loggedOut, setLoggedOut] = useState(false);

  const startSession = useCallback(async (path: string, body: object) => {
    const { data } = await apiRequest<{ data: { token: string; user: User } }>(path, {
      method: "POST",
      body,
      auth: false,
    });
    saveSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    setLoggedOut(false);
  }, []);

  const login = useCallback(
    (email: string, password: string) => startSession("/auth/signin", { email, password }),
    [startSession],
  );

  const register = useCallback(
    (username: string, email: string, password: string) =>
      startSession("/auth/signup", { username, email, password }),
    [startSession],
  );

  const logout = useCallback(() => {
    clearSession();
    sessionStorage.removeItem(PROMPT_DRAFT_KEY);
    setToken(null);
    setUser(null);
    setLoggedOut(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{ token, userId: userIdFromToken(token), user, loggedOut, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

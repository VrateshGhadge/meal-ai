import type { User } from "../lib/types";

// The sign-in is kept in the browser so it survives a page refresh.
const TOKEN_KEY = "token";
const USER_KEY = "user";

export function saveSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function savedToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function savedUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? "null");
  } catch {
    return null;
  }
}

import { clearSession, savedToken } from "../auth/session";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

// The server goes to sleep after 15 minutes without visitors, and then needs several seconds to start.
const AWAKE_FOR = 10 * 60 * 1000;
let lastWake = -Infinity;

/** Starts the server in the background, so it's ready by the time someone has typed their password. */
export function wakeServer() {
  if (Date.now() - lastWake < AWAKE_FOR) return;
  lastWake = Date.now();
  fetch(API_BASE_URL.replace(/\/api\/?$/, "/health"), { mode: "no-cors" }).catch(() => {
    lastWake = -Infinity; // it didn't get through, so the next call may try again
  });
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = savedToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Couldn’t reach MealAI. Try again.", 0);
  }

  if (response.status === 401 && auth) {
    clearSession();
    window.location.href = "/login";
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data?.message || data?.msg || `Request failed (${response.status})`, response.status);
  }

  return data as T;
}

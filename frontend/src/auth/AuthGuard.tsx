import { useEffect, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { wakeServer } from "../api/client";
import { useAuth } from "./AuthContext";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { token, loggedOut } = useAuth();
  if (!token) return <Navigate to={loggedOut ? "/" : "/login"} replace />;
  return <>{children}</>;
}

export function GuestGuard({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  useEffect(() => {
    if (!token) wakeServer();
  }, [token]);
  if (token) return <Navigate to="/today" replace />;
  return <>{children}</>;
}

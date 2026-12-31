import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { ReactNode } from "react";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { token, loggedOut } = useAuth();
  if (!token) return <Navigate to={loggedOut ? "/" : "/login"} replace />;
  return <>{children}</>;
}

export function GuestGuard({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  if (token) return <Navigate to="/today" replace />;
  return <>{children}</>;
}

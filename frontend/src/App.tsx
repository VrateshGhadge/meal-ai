import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthGuard, GuestGuard } from "./auth/AuthGuard";
import { Spinner } from "./components/Spinner";
import { useScrollPosition } from "./hooks/useScrollPosition";

const LandingPage = lazy(() => import("./pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => import("./pages/AuthPage").then((m) => ({ default: m.AuthPage })));
const TodayPage = lazy(() => import("./pages/TodayPage").then((m) => ({ default: m.TodayPage })));
const LibraryPage = lazy(() => import("./pages/LibraryPage").then((m) => ({ default: m.LibraryPage })));
const CreatePage = lazy(() => import("./pages/CreatePage").then((m) => ({ default: m.CreatePage })));
const RecipeDetailPage = lazy(() =>
  import("./pages/RecipeDetailPage").then((m) => ({ default: m.RecipeDetailPage })),
);

function PageFallback() {
  return (
    <div className="flex items-center justify-center py-16">
      <Spinner size={28} />
    </div>
  );
}

export default function App() {
  useScrollPosition();
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route
          path="/"
          element={
            <GuestGuard>
              <LandingPage />
            </GuestGuard>
          }
        />
        <Route
          path="/login"
          element={
            <GuestGuard>
              <AuthPage />
            </GuestGuard>
          }
        />
        <Route
          element={
            <AuthGuard>
              <Layout />
            </AuthGuard>
          }
        >
          <Route path="/today" element={<TodayPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        </Route>
        <Route
          path="/create"
          element={
            <AuthGuard>
              <CreatePage />
            </AuthGuard>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

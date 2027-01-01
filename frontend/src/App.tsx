import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthGuard, GuestGuard } from "./auth/AuthGuard";
import { Spinner } from "./components/Spinner";
import { useScrollPosition } from "./hooks/useScrollPosition";

const landing = () => import("./pages/LandingPage");
const auth = () => import("./pages/AuthPage");
const today = () => import("./pages/TodayPage");
const library = () => import("./pages/LibraryPage");
const create = () => import("./pages/CreatePage");
const recipeDetail = () => import("./pages/RecipeDetailPage");

const LandingPage = lazy(() => landing().then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => auth().then((m) => ({ default: m.AuthPage })));
const TodayPage = lazy(() => today().then((m) => ({ default: m.TodayPage })));
const LibraryPage = lazy(() => library().then((m) => ({ default: m.LibraryPage })));
const CreatePage = lazy(() => create().then((m) => ({ default: m.CreatePage })));
const RecipeDetailPage = lazy(() => recipeDetail().then((m) => ({ default: m.RecipeDetailPage })));

/** Fetches the code of the other pages once the first one has settled, so they open at once. */
function useOtherPagesReady() {
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const page of [auth, today, library, create, recipeDetail]) page().catch(() => {});
    }, 3000);
    return () => clearTimeout(timer);
  }, []);
}

function PageFallback() {
  return (
    <div className="flex items-center justify-center py-16">
      <Spinner size={28} />
    </div>
  );
}

export default function App() {
  useScrollPosition();
  useOtherPagesReady();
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

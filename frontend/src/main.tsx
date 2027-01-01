import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./hooks/useToast";
import "./index.css";

// A toolbar for leaving notes on the page. Only in development: it's left out of the built site.
const Agentation = import.meta.env.DEV
  ? lazy(() =>
      import("agentation")
        .then((m) => ({ default: m.Agentation }))
        .catch(() => ({ default: () => null })), // the site must still work without it
    )
  : null;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
    {Agentation && (
      <Suspense>
        <Agentation />
      </Suspense>
    )}
  </React.StrictMode>,
);

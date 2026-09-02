import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { fadeUp } from "../lib/format";
import { Logo } from "../components/Logo";
import { useAuth } from "../auth/AuthContext";

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password || (!isLogin && !username)) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    try {
      if (isLogin) await login(email, password);
      else await register(username, email, password);
      navigate("/today");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      <motion.div {...fadeUp} className="flex-1 flex flex-col justify-center px-6 sm:px-10 lg:px-16 xl:px-24 py-10">
        <div className="max-w-[380px] w-full mx-auto space-y-8">
          <div className="space-y-3">
            <Logo size={26} className="text-foreground" />
            <div className="space-y-1">
              <h1 className="font-[var(--font-display)] text-[1.55rem] font-medium tracking-tight leading-tight">
                {isLogin ? "Welcome back" : "Create your account"}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {isLogin ? "Sign in to continue planning your meals." : "Start planning your meals in minutes."}
              </p>
            </div>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {!isLogin && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium tracking-wide text-foreground" htmlFor="username">
                    Username
                  </label>
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    placeholder="johndoe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    aria-invalid={!!error}
                    aria-describedby={error ? "auth-error" : undefined}
                    className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-medium tracking-wide text-foreground" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="john@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? "auth-error" : undefined}
                  className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium tracking-wide text-foreground" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? "auth-error" : undefined}
                  className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>
            </div>

            {error && (
              <div id="auth-error" role="alert" aria-live="assertive" className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="size-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
              ) : isLogin ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="text-center border-t border-border pt-6">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError("");
              }}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </motion.div>

      <div className="hidden lg:flex lg:flex-1 relative bg-secondary overflow-hidden">
        <img src="/assets/fdef8.png" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/55 via-foreground/10 to-transparent" />
        <div className="relative mt-auto p-10 max-w-lg">
          <p className="font-[var(--font-display)] text-2xl font-medium leading-tight tracking-tight text-primary-foreground">
            Plan beautifully. Eat well. Let the assistant handle the rest.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-primary-foreground/80">
            MealAI brings your recipes, daily plan, and nutrition together — with an AI assistant that feels like part of the kitchen.
          </p>
        </div>
      </div>
    </div>
  );
}

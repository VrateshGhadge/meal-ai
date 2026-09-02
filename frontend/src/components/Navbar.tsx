import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Menu, X, User, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Logo } from "./Logo";
import { useAuth } from "../auth/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative inline-flex items-center py-1 text-[13px] tracking-wide transition-colors ${
    isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
  }`;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 bg-background border-b border-border">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 h-[3.75rem] flex items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <NavLink to="/today" aria-label="MealAI home" className="inline-flex items-center text-foreground">
            <Logo size={22} className="text-foreground" />
          </NavLink>
          <nav className="hidden sm:flex items-center gap-7">
            <NavLink to="/today" className={linkClass}>
              {({ isActive }) => (
                <span className="relative">
                  Today
                  {isActive && <span className="absolute -bottom-1 left-0 right-0 h-px bg-foreground" />}
                </span>
              )}
            </NavLink>
            <NavLink to="/library" className={linkClass}>
              {({ isActive }) => (
                <span className="relative">
                  Recipes
                  {isActive && <span className="absolute -bottom-1 left-0 right-0 h-px bg-foreground" />}
                </span>
              )}
            </NavLink>
            <NavLink to="/create" className={linkClass}>
              {({ isActive }) => (
                <span className="relative">
                  Create
                  {isActive && <span className="absolute -bottom-1 left-0 right-0 h-px bg-foreground" />}
                </span>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex sm:hidden size-11 min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>

          <div className="relative hidden sm:block">
            <button
              onClick={() => setUserMenuOpen((v) => !v)}
              className="flex size-11 min-h-11 min-w-11 items-center justify-center rounded-full bg-secondary border border-border text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Account menu"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-controls="user-menu"
            >
              <User size={15} />
            </button>
            <AnimatePresence>
              {userMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  id="user-menu"
                  role="menu"
                  className="absolute right-0 top-full mt-3 w-56 overflow-hidden rounded-xl border border-border bg-card shadow-elevated z-40"
                >
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground">Account</p>
                    <p className="text-sm font-medium text-foreground mt-1">Signed in</p>
                  </div>
                  <div className="p-1.5">
                    <button
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut size={14} />
                      Log out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {userMenuOpen && (
              <button
                aria-hidden
                tabIndex={-1}
                className="fixed inset-0 z-30"
                onClick={() => setUserMenuOpen(false)}
              />
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="sm:hidden border-t border-border bg-background px-5 py-4"
          >
            <div className="space-y-1">
              <NavLink
                to="/today"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-4 py-3.5 text-[15px] transition-colors ${isActive ? "bg-secondary text-foreground font-medium" : "text-muted-foreground"}`
                }
              >
                Today
              </NavLink>
              <NavLink
                to="/library"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-4 py-3.5 text-[15px] transition-colors ${isActive ? "bg-secondary text-foreground font-medium" : "text-muted-foreground"}`
                }
              >
                Recipes
              </NavLink>
              <NavLink
                to="/create"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-4 py-3.5 text-[15px] transition-colors ${isActive ? "bg-secondary text-foreground font-medium" : "text-muted-foreground"}`
                }
              >
                Create
              </NavLink>
              <button
                onClick={handleLogout}
                className="w-full text-left rounded-xl px-4 py-3.5 text-[15px] text-muted-foreground hover:text-foreground transition-colors"
              >
                Log out
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

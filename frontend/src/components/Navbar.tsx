import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const LINKS = [
  { label: "Today", to: "/today", paths: ["/today"] },
  { label: "Recipes", to: "/library", paths: ["/library", "/recipes"] },
  { label: "Create", to: "/create", paths: ["/create"] },
];

export function Navbar() {
  const [open, setOpen] = useState<"account" | "menu" | null>(null);
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const close = () => setOpen(null);
  const toggle = (name: "account" | "menu") => setOpen((current) => (current === name ? null : name));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const links = (className: string) =>
    LINKS.map((link) => {
      const current = link.paths.some((path) => pathname.startsWith(path));
      return (
        <Link
          key={link.to}
          to={link.to}
          onClick={close}
          aria-current={current ? "page" : undefined}
          className={`btn hover:bg-mist-hover ${current ? "bg-mist" : ""} ${className}`}
        >
          {link.label}
        </Link>
      );
    });

  return (
    <div className="sticky top-3 z-20 mx-[clamp(12px,2.5vw,32px)]">
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={close}
          className="fixed inset-0 cursor-default"
        />
      )}
      <header className="relative mx-auto flex h-16 max-w-[1296px] items-center justify-between gap-5 rounded-[32px] bg-white pr-2.5 pl-5 shadow-[0_10px_34px_-16px_rgba(32,52,92,0.4)]">
        <Link to="/today" onClick={close} aria-label="MealAI, go to Today" className="flex-none">
          <img src="/logo.svg" alt="" className="h-9 w-[145px]" />
        </Link>

        <nav aria-label="Main" className="hidden gap-1 text-base tablet:flex">
          {links("min-h-11 rounded-[22px] px-[18px]")}
        </nav>

        <button
          type="button"
          onClick={() => toggle("account")}
          aria-expanded={open === "account"}
          aria-label="Account menu"
          className="btn btn-soft hidden h-11 min-w-0 gap-2 rounded-[22px] pr-3.5 pl-1.5 text-base tablet:flex"
        >
          <span aria-hidden className="grid size-8 flex-none place-items-center rounded-full bg-[#FBE3CD] uppercase">
            {user?.username[0] ?? "A"}
          </span>
          <span className="max-w-40 truncate">{user?.username ?? "Account"}</span>
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className="stroke-icon flex-none">
            <path d="M3 5l4 4 4-4" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => toggle("menu")}
          aria-expanded={open === "menu"}
          aria-label="Menu"
          className="btn btn-soft size-11 rounded-full tablet:hidden"
        >
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" className="stroke-icon">
            <path d={open === "menu" ? "M5 5l10 10M15 5L5 15" : "M3 7h14M3 13h14"} />
          </svg>
        </button>

        {open === "account" && (
          <div className="absolute top-[74px] right-0 hidden w-[230px] animate-pop flex-col gap-1 rounded-[26px] bg-white p-2.5 shadow-[0_24px_60px_-20px_rgba(32,52,92,0.45)] tablet:flex">
            <p className="px-3.5 py-2.5 text-base break-words text-ink-muted">
              Signed in{user && " as "}
              {user && <strong className="font-semibold text-ink">{user.username}</strong>}
            </p>
            <button
              type="button"
              onClick={logout}
              className="btn btn-soft min-h-[46px] justify-start rounded-[18px] px-3.5"
            >
              Log out
            </button>
          </div>
        )}

        {open === "menu" && (
          <div className="absolute inset-x-0 top-[74px] flex animate-pop flex-col gap-1 rounded-[32px] bg-white p-3 shadow-[0_24px_60px_-16px_rgba(32,52,92,0.5)] tablet:hidden">
            {links("min-h-[60px] justify-start rounded-[22px] px-5 text-2xl leading-normal tracking-[-0.03em]")}
            <div className="flex items-center justify-between gap-3 pt-3.5 pr-2 pb-1 pl-5">
              <span className="min-w-0 truncate text-ink-muted">{user?.username ?? "Signed in"}</span>
              <button type="button" onClick={logout} className="btn btn-soft min-h-[46px] flex-none rounded-[23px] px-5">
                Log out
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

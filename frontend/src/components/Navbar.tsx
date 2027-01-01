import { useEffect, useRef, useState } from "react";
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
  const headerRef = useRef<HTMLElement>(null);
  const close = () => setOpen(null);
  const toggle = (name: "account" | "menu") => setOpen((current) => (current === name ? null : name));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Back to the button that opened the menu, which is about to disappear
      headerRef.current?.querySelector<HTMLElement>("[aria-expanded=true]")?.focus();
      close();
    };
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

  const logOutLabel = (
    <>
      <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" className="stroke-icon flex-none">
        <path d="M7 3H4.5A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H7M11.5 12.5L15 9l-3.5-3.5M15 9H7.5" />
      </svg>
      Log out
    </>
  );

  return (
    <div className="sticky top-3 z-20 mx-[clamp(12px,2.5vw,32px)]">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="btn btn-dark btn-sm sr-only focus:not-sr-only focus:absolute focus:top-2.5 focus:left-2.5 focus:z-10 focus:px-5"
      >
        Skip to content
      </a>
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={close}
          className="fixed inset-0 cursor-default"
        />
      )}
      <header
        ref={headerRef}
        className="relative mx-auto flex h-16 max-w-[1296px] items-center justify-between gap-5 rounded-[32px] bg-white pr-2.5 pl-5 shadow-[0_10px_34px_-16px_rgba(32,52,92,0.4)]"
      >
        <Link to="/today" onClick={close} aria-label="MealAI, go to Today" className="flex h-11 flex-none items-center">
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
          <div className="absolute top-[74px] right-0 hidden w-[230px] origin-top-right animate-pop flex-col gap-1 rounded-[26px] bg-white p-2.5 shadow-[0_24px_60px_-20px_rgba(32,52,92,0.45)] [animation-duration:.25s] tablet:flex">
            <p className="px-3.5 py-2.5 text-base break-words text-ink-muted">
              Signed in{user && " as "}
              {user && <strong className="font-semibold text-ink">{user.username}</strong>}
            </p>
            <button
              type="button"
              onClick={logout}
              className="btn btn-soft-red min-h-[46px] justify-start gap-2.5 rounded-[18px] px-3.5"
            >
              {logOutLabel}
            </button>
          </div>
        )}

        {open === "menu" && (
          <div className="absolute inset-x-0 top-[74px] flex origin-top animate-pop flex-col gap-1 rounded-[32px] bg-white p-3 shadow-[0_24px_60px_-16px_rgba(32,52,92,0.5)] [animation-duration:.25s] tablet:hidden">
            {links("min-h-[60px] justify-start rounded-[22px] px-5 text-2xl leading-normal tracking-[-0.03em]")}
            <div className="flex items-center justify-between gap-3 pt-3.5 pr-2 pb-1 pl-5">
              <span className="min-w-0 truncate text-ink-muted">{user?.username ?? "Signed in"}</span>
              <button
                type="button"
                onClick={logout}
                className="btn btn-soft-red min-h-[46px] flex-none gap-2.5 rounded-[23px] px-5"
              >
                {logOutLabel}
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

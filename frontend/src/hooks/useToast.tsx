import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

type ToastType = "success" | "error";
/** Something to press in the message: a link to a page, or a button. */
type ToastAction = { label: string } & ({ to: string } | { onClick: () => void; autoFocus?: boolean });
type Toast = { id: number; message: string; type: ToastType; action?: ToastAction };
type ToastContextValue = {
  show: (message: string, type?: ToastType, action?: ToastAction) => void;
};

const SHOWN_FOR_MS = 5200;
const SHOWN_LONGER_MS = 10000; // errors, and messages with something to press
const LOOKS = {
  success: { badge: "bg-[#A9D545]", icon: "M3.5 8.5l3 3 6-7" },
  error: { badge: "bg-[#FFB08F]", icon: "M8 3.5v5.5M8 12.4v.1" },
};

const ToastContext = createContext<ToastContextValue | null>(null);
let nextId = 1;

/** Shows one short message at a time at the bottom of the screen. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [held, setHeld] = useState(false); // pointed at or focused, so it stays
  const close = () => {
    setToast(null);
    setHeld(false);
  };

  const show = useCallback((message: string, type: ToastType = "success", action?: ToastAction) => {
    setToast({ id: nextId++, message, type, action });
    setHeld(false); // the message being pointed at is gone
  }, []);

  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(close, toast.action || toast.type === "error" ? SHOWN_LONGER_MS : SHOWN_FOR_MS);
    return () => clearTimeout(timer);
  }, [toast, held]);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className="pointer-events-auto flex max-w-[560px] animate-pop items-center gap-3 rounded-[30px] bg-ink py-2 pr-2 pl-3.5 text-white shadow-[0_24px_50px_-18px_rgba(20,39,31,0.7)]"
          >
            <span
              aria-hidden
              className={`grid size-7 flex-none place-items-center rounded-full text-ink ${LOOKS[toast.type].badge}`}
            >
              <Icon path={LOOKS[toast.type].icon} strokeWidth={2.4} />
            </span>
            <span className="min-w-0 py-1.5 leading-[1.35]">{toast.message}</span>
            {toast.action && <ActionControl action={toast.action} onDone={close} />}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={close}
              className="btn grid size-11 flex-none place-items-center rounded-full hover:bg-white/12"
            >
              <Icon path="M4 4l8 8M12 4l-8 8" strokeWidth={2} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

function ActionControl({ action, onDone }: { action: ToastAction; onDone: () => void }) {
  const look = "link [--line-y:calc(50%+13px)] inline-flex min-h-11 flex-none cursor-pointer items-center px-1 font-semibold text-[#C6EB7A]";
  if ("to" in action) {
    return (
      <Link to={action.to} onClick={onDone} className={look}>
        {action.label}
      </Link>
    );
  }
  return (
    <button
      type="button"
      autoFocus={action.autoFocus}
      onClick={() => {
        onDone();
        action.onClick();
      }}
      className={look}
    >
      {action.label}
    </button>
  );
}

function Icon({ path, strokeWidth }: { path: string; strokeWidth: number }) {
  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

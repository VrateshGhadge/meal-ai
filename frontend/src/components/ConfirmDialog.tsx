import { useEffect, useRef, type KeyboardEvent } from "react";

type Props = {
  title: string;
  body: string;
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Asks before doing something that can't be undone. Render it only while it is open. */
export function ConfirmDialog({ title, body, action, onConfirm, onCancel }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // Start on the safe button, and put the focus back afterwards.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") onCancel();
    if (e.key === "Tab") {
      e.preventDefault();
      const next = document.activeElement === cancelRef.current ? confirmRef : cancelRef;
      next.current?.focus();
    }
  };

  return (
    <div
      onKeyDown={onKeyDown}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
      className="fixed inset-0 z-[60] grid animate-dim place-items-center bg-ink/42 p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        className="flex w-[min(420px,100%)] animate-pop flex-col gap-2.5 [animation-duration:.35s] rounded-[36px] bg-white p-[30px] shadow-[0_40px_90px_-30px_rgba(20,39,31,0.6)]"
      >
        <h2 id="confirm-title" className="text-[28px] leading-[1.12] font-medium tracking-[-0.035em] text-balance">
          {title}
        </h2>
        <p id="confirm-body" className="text-ink-muted">
          {body}
        </p>
        <div className="grid grid-cols-2 gap-2.5 pt-[18px]">
          <button ref={cancelRef} type="button" onClick={onCancel} className="btn btn-soft btn-lg px-3">
            Keep it
          </button>
          <button ref={confirmRef} type="button" onClick={onConfirm} className="btn btn-red btn-lg px-3">
            {action}
          </button>
        </div>
      </div>
    </div>
  );
}

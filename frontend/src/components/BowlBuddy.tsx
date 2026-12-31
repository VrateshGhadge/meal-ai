import { useEffect, useId, useRef } from "react";

export type Mood = "happy" | "shy" | "cooking" | "asleep" | "sad";

const SMILE = "M43.5 71.5C46 77 54 77 56.5 71.5";
const MOUTHS: Partial<Record<Mood, string>> = {
  sad: "M44 76C46.5 71.5 53.5 71.5 56 76",
  asleep: "M47 74C48.5 75.6 51.5 75.6 53 74",
};
const BOWL = "M9 48H91C95 48 97 50 96.6 54C94 80 76 95 50 95S6 80 3.4 54C3 50 5 48 9 48Z";

/** Put this ref on a page and any bowl buddy inside it looks towards the pointer. */
export function useWatchPointer<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      ref.current?.style.setProperty("--ex", ((e.clientX / innerWidth) * 2 - 1).toFixed(2));
      ref.current?.style.setProperty("--ey", ((e.clientY / innerHeight) * 2 - 1).toFixed(2));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return ref;
}

/** The MealAI mascot. It fills the width of its parent. */
export function BowlBuddy({ mood = "happy" }: { mood?: Mood }) {
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  const eyesShut = mood === "shy" || mood === "asleep";

  return (
    <svg aria-hidden viewBox="0 -4 100 104" className="block aspect-square w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}rice`} gradientUnits="userSpaceOnUse" x1="40" y1="16" x2="60" y2="54">
          <stop offset="0" stopColor="#FDEBDC" />
          <stop offset="0.5" stopColor="#FDE6D3" />
          <stop offset="1" stopColor="#F8CBA8" />
        </linearGradient>
        <linearGradient id={`${id}bowl`} gradientUnits="userSpaceOnUse" x1="50" y1="48" x2="50" y2="95">
          <stop offset="0" stopColor="#3F86DB" />
          <stop offset="0.5" stopColor="#82B8EF" />
          <stop offset="1" stopColor="#FBD0B0" />
        </linearGradient>
        <radialGradient id={`${id}shine`} gradientUnits="userSpaceOnUse" cx="28" cy="54" r="36">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}leaf`} gradientUnits="userSpaceOnUse" x1="50" y1="26" x2="66" y2="4">
          <stop offset="0" stopColor="#7DB928" />
          <stop offset="1" stopColor="#B5DB5A" />
        </linearGradient>
        <filter id={`${id}soft`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <clipPath id={`${id}clip`}>
          <path d={BOWL} />
        </clipPath>
      </defs>

      <g className={mood === "cooking" ? "origin-[50%_92%] animate-bob" : undefined}>
        {mood === "cooking" && (
          <g stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none">
            <path className="animate-steam" d="M24 20c-4-6 4-9 0-16" />
            <path className="animate-steam [animation-delay:.7s]" d="M80 18c-4-6 4-9 0-16" />
          </g>
        )}
        <g className="origin-[50px_24px] animate-leaf" fill={url("leaf")}>
          <path d="M50 24C48 12 55 4 70 4C70 16 62 23 50 24Z" />
          <path d="M50 24C46 17 40 13 32 13C33 21 40 26 50 24Z" />
        </g>
        <path d="M10 55C6 40 18 30 29 33C32 17 56 12 65 27C79 21 94 34 90 55Z" fill={url("rice")} />
        <ellipse
          cx="41"
          cy="26"
          rx="8"
          ry="4.5"
          fill="#FFFFFF"
          opacity="0.9"
          transform="rotate(-24 41 26)"
          filter={url("soft")}
        />
        <path d={BOWL} fill={url("bowl")} />
        <g clipPath={url("clip")}>
          <rect x="0" y="46" width="100" height="50" fill={url("shine")} />
          <ellipse cx="23.5" cy="74" rx="6.5" ry="4" fill="#F59C7C" opacity="0.6" />
          <ellipse cx="76.5" cy="74" rx="6.5" ry="4" fill="#F59C7C" opacity="0.6" />
        </g>

        <g
          stroke="#14271F"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          style={{ transform: "translate(calc(var(--ex, 0) * 2px), calc(var(--ey, 0) * 1.6px))" }}
        >
          {eyesShut ? (
            <path d="M30 66q5 4.5 10 0M60 66q5 4.5 10 0" />
          ) : (
            <g className="origin-center animate-blink [transform-box:fill-box]" stroke="none">
              <ellipse cx="35" cy="66" rx="4.6" ry="6" fill="#14271F" />
              <ellipse cx="65" cy="66" rx="4.6" ry="6" fill="#14271F" />
              <circle cx="36.6" cy="63.6" r="1.7" fill="#FFFFFF" />
              <circle cx="66.6" cy="63.6" r="1.7" fill="#FFFFFF" />
            </g>
          )}
          <path d={MOUTHS[mood] ?? SMILE} />
        </g>
      </g>
    </svg>
  );
}

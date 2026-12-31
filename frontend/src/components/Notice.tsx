import type { ReactNode } from "react";
import { BowlBuddy } from "./BowlBuddy";

/** A sad bowl buddy with a short explanation, for when there is nothing to show. */
export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div role="status" className="flex animate-pop flex-col items-center gap-[18px] px-5 pt-14 pb-[72px] text-center">
      <div className="w-[150px]">
        <BowlBuddy mood="sad" />
      </div>
      <h2 className="text-[clamp(28px,3vw,40px)] leading-[1.08] font-medium tracking-[-0.04em] text-balance">
        {title}
      </h2>
      <p className="max-w-[440px] text-balance text-ink-muted">{text}</p>
      <div className="flex flex-wrap justify-center gap-3 pt-1.5">{children}</div>
    </div>
  );
}

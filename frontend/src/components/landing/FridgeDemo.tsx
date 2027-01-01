import { useMemo, useRef } from "react";
import { useInView } from "motion/react";
import { BowlBuddy } from "../BowlBuddy";
import { Stage, type Act } from "../../stageshow";
import { useWidth } from "./useWidth";

type Scene = { text: string; step: "asking" | "cooking" | "ready" };

const PROMPT = "Rice, broccoli, two eggs";
const ASKING: Scene = { text: "", step: "asking" };
const READY: Scene = { text: PROMPT, step: "ready" };
const HEIGHT = 312;

/** What is in the fridge gets typed, the bowl cooks, and a recipe comes up. Plays once. */
export function FridgeDemo() {
  const [ref, width] = useWidth<HTMLDivElement>(385);
  const visible = useRef(false);
  visible.current = useInView(ref, { once: true, amount: 0.6 });

  const script = useMemo(
    () => async (a: Act<Scene>) => {
      while (!visible.current) await a.wait(120);
      await a.wait(500);
      await a.type("text", PROMPT, { interval: 48 });
      await a.wait(350);
      await a.set({ step: "cooking" });
      await a.wait(1700);
      await a.set({ step: "ready" });
      await a.wait(900);
    },
    [],
  );

  return (
    <div ref={ref} aria-hidden>
      <Stage<Scene>
        width={width}
        height={HEIGHT}
        initial={ASKING}
        poster={READY}
        script={script}
        play="once"
        tokens={{ "--ss-font": "var(--font-sans)" }}
      >
        {({ text, step }) => (
          <div className="absolute inset-0 overflow-hidden text-[17px] leading-normal text-ink">
            <div className="absolute inset-x-7 top-0 flex h-[54px] items-center rounded-[27px] bg-white px-5">
              {text ? (
                <span className="truncate">{text}</span>
              ) : (
                <span className="truncate text-[#5a6b63]">What’s in the fridge?</span>
              )}
            </div>
            <div className="absolute top-[72px] left-1/2 w-[112px] -translate-x-1/2">
              <BowlBuddy mood={step === "cooking" ? "cooking" : "happy"} />
            </div>
            <div
              className={`absolute inset-x-7 top-[166px] h-[190px] rounded-[26px] bg-white px-5 pt-[18px] shadow-[0_-8px_36px_-16px_rgba(60,90,30,0.4)] transition-transform duration-[900ms] ease-[cubic-bezier(.25,.8,.25,1)] ${
                step === "ready" ? "" : "translate-y-[170px]"
              }`}
            >
              <div className="text-xl leading-7 font-semibold tracking-[-0.02em]">Broccoli egg fried rice</div>
              <div className="mt-1 text-base leading-6 text-ink-muted">Start with the rice, cold from the fridge.</div>
              <div className="mt-4 h-2 w-[82%] rounded-full bg-mist-hover" />
              <div className="mt-3 h-2 w-[64%] rounded-full bg-mist-hover" />
            </div>
          </div>
        )}
      </Stage>
    </div>
  );
}

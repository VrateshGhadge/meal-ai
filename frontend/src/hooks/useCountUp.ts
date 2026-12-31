import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";

/** Returns a whole number that runs to `goal` whenever `goal` changes. */
export function useCountUp(goal: number): number {
  const [shown, setShown] = useState(goal);
  const current = useRef(goal);
  const still = useReducedMotion();

  useEffect(() => {
    const run = animate(current.current, goal, {
      duration: still ? 0 : 0.65,
      ease: (t) => 1 - Math.pow(1 - t, 3),
      onUpdate: (value) => {
        current.current = value;
        setShown(Math.round(value));
      },
    });
    return () => run.stop();
  }, [goal, still]);

  return shown;
}

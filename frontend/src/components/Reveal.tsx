import { useRef, type ReactNode, type RefObject } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * How far an element has come into view, as 0 to 1: 0 when its top edge reaches the
 * bottom of the window, 1 when all of it is showing. `range` picks a part of that.
 */
export function useEntry(ref: RefObject<HTMLElement | null>, range: [number, number] = [0, 1]) {
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });
  return useTransform(scrollYProgress, range, [0, 1]);
}

type RevealProps = {
  as?: "div" | "article" | "h2";
  range?: [number, number];
  id?: string;
  className?: string;
  children: ReactNode;
};

/** Slides, scales and fades its content in as the page scrolls to it. */
export function Reveal({ as = "div", range = [0, 0.8], id, className, children }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const shown = useEntry(ref, range);
  const opacity = useTransform(shown, [0, 1], [0.15, 1]);
  const y = useTransform(shown, [0, 1], [64, 0]);
  const scale = useTransform(shown, [0, 1], [0.96, 1]);
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag ref={ref} id={id} className={className} style={still ? undefined : { opacity, y, scale }}>
      {children}
    </Tag>
  );
}

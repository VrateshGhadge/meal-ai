import { useRef, type ReactNode, type RefObject } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * How far an element has come into view, as 0 to 1: 0 when its top edge reaches the
 * bottom of the window, 1 when all of it is showing. `range` picks a part of that.
 * With `soon`, it is 1 as soon as the top edge is a little way in, which suits tall elements.
 */
export function useEntry(ref: RefObject<HTMLElement | null>, range: [number, number] = [0, 1], soon = false) {
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", soon ? "start 85%" : "end end"],
  });
  return useTransform(scrollYProgress, range, [0, 1]);
}

type RevealProps = {
  as?: "div" | "article" | "section" | "h2";
  range?: [number, number];
  /** A smaller movement, for the pages people use every day. */
  gentle?: boolean;
  id?: string;
  className?: string;
  "aria-label"?: string;
  children: ReactNode;
};

/** Slides, scales and fades its content in as the page scrolls to it. */
export function Reveal({ as = "div", gentle, range = [0, gentle ? 1 : 0.8], children, ...rest }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const shown = useEntry(ref, range, gentle);
  const opacity = useTransform(shown, [0, 1], [0.15, 1]);
  const y = useTransform(shown, [0, 1], [gentle ? 54 : 64, 0]);
  const scale = useTransform(shown, [0, 1], [gentle ? 0.97 : 0.96, 1]);
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag ref={ref} {...rest} style={still ? undefined : { opacity, y, scale }}>
      {children}
    </Tag>
  );
}

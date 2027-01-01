import { useLayoutEffect, useRef, useState } from "react";

/** An element's width, so a scene inside it can be drawn to fit at full size. */
export function useWidth<T extends HTMLElement>(initial: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // offsetWidth ignores the scale of an entrance animation
    const measure = () => setWidth(Math.max(1, el.offsetWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

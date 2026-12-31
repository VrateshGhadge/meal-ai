import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const GIVE_UP_MS = 4000;
const jumpTo = (top: number) => window.scrollTo({ top, behavior: "instant" });

/**
 * Opens each new page at the top, and returns to the same place on Back and Forward.
 * The browser can't do the second part itself, because the content is still loading.
 */
export function useScrollPosition() {
  const { key, pathname } = useLocation();
  const type = useNavigationType();
  const positions = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    if (type !== "POP") {
      jumpTo(0);
      return;
    }
    const target = positions.current.get(key);
    if (!target) return;

    const isTallEnough = () => document.documentElement.scrollHeight - window.innerHeight >= target;
    const restore = () => {
      if (!isTallEnough()) return;
      jumpTo(target);
      stop();
    };
    const observer = new ResizeObserver(restore);
    const timer = setTimeout(() => stop(), GIVE_UP_MS);
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
    observer.observe(document.body);
    // Never move the page once the user has started scrolling.
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return stop;
    // Typing in the recipe search changes the key but not the page, and shouldn't scroll.
  }, [pathname]);

  // A layout effect, so the listener changes together with the page. Otherwise the jump
  // to the top would be saved as the old page's position.
  useLayoutEffect(() => {
    const save = () => positions.current.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key]);
}

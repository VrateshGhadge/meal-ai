import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, useReducedMotion } from "motion/react";
import { BowlBuddy, useWatchPointer } from "../BowlBuddy";
import { Hills, Sky } from "../Sky";

/** The end of the page: the bowl climbs up from behind the hills on a calm evening. */
export function Closing() {
  const pageRef = useWatchPointer<HTMLElement>();
  const cardRef = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  // Watches the card, because the bowl starts out of sight.
  const seen = useInView(cardRef, { once: true, amount: 0.5 });

  return (
    <section ref={pageRef} className="mx-auto max-w-[1408px] px-6 max-[480px]:px-3">
      <div
        ref={cardRef}
        className="relative flex h-[700px] flex-col items-center overflow-hidden rounded-[48px] px-6 pt-[clamp(56px,7vw,92px)] text-center max-[480px]:h-[620px] max-[480px]:rounded-[36px]"
      >
        <Sky time="evening" />
        <motion.div
          aria-hidden
          className="absolute bottom-[112px] left-1/2 -ml-[115px] w-[230px] max-[480px]:bottom-[126px] max-[480px]:-ml-[95px] max-[480px]:w-[190px] max-[360px]:-ml-[75px] max-[360px]:w-[150px]"
          initial={still ? false : { y: 220 }}
          animate={seen || still ? { y: 0 } : undefined}
          transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <BowlBuddy />
        </motion.div>
        <Hills time="evening" className="h-[210px]" />

        <h2 className="relative max-w-[11em] text-[clamp(42px,5vw,70px)] leading-none font-medium tracking-[-0.05em] text-balance text-white">
          Start with tonight’s dinner.
        </h2>
        <Link to="/login" className="btn btn-light btn-lg relative mt-8">
          Plan my day
        </Link>
      </div>

      <footer className="flex flex-col items-center gap-10 overflow-hidden pt-12 text-base">
        <nav aria-label="Footer" className="flex gap-7">
          <a className="link" href="#features">
            Features
          </a>
          <a className="link" href="#recipes">
            Recipes
          </a>
          <Link className="link" to="/login">
            Sign in
          </Link>
        </nav>
        {/* The name fades away into the end of the page */}
        <img
          src="/logo.svg"
          alt="MealAI"
          className="-mb-[3%] aspect-[4.025] w-[min(100%,1080px)] [mask-image:linear-gradient(#000_45%,transparent_96%)]"
        />
      </footer>
    </section>
  );
}

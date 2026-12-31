import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useTransform } from "motion/react";
import { useEntry } from "../Reveal";

/** The end of the page: an empty plate rises like the moon. */
export function Closing() {
  const moonRef = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const risen = useEntry(moonRef);
  const y = useTransform(risen, [0, 1], [260, 0]);

  return (
    <section className="relative h-[860px] overflow-hidden bg-[linear-gradient(180deg,#FFFFFF_0%,#D9E4F6_16%,#8093D2_40%,#35458F_66%,#1B2657_100%)] text-white">
      <motion.div
        ref={moonRef}
        aria-hidden
        className="absolute top-[190px] left-1/2 -ml-[105px] size-[210px] rounded-full bg-[#FFFDF6] shadow-[0_0_110px_34px_rgba(255,250,232,0.5),inset_-10px_-12px_26px_rgba(110,120,170,0.28)]"
        style={still ? undefined : { y }}
      >
        <div className="absolute inset-[15%] rounded-full bg-[#F8F6F0] shadow-[inset_5px_6px_14px_rgba(90,100,150,0.24),0_0_0_1px_rgba(255,255,255,0.9)]" />
      </motion.div>

      <svg
        aria-hidden
        viewBox="0 0 1440 300"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 h-[300px] w-full"
      >
        <path d="M0 110C220 30 430 50 690 104S1180 130 1440 40V300H0Z" fill="#26346F" />
        <path d="M0 200C260 110 560 200 800 186S1230 100 1440 158V300H0Z" fill="#17204A" />
      </svg>

      <div className="absolute inset-x-6 top-[446px] flex flex-col items-center gap-7 text-center">
        <h2 className="text-[clamp(38px,5vw,70px)] leading-[1.02] font-medium tracking-[-0.05em] text-balance">
          Your plate is still empty.
        </h2>
        <Link to="/login" className="btn btn-light min-h-[54px] rounded-[27px] px-7 text-lg">
          Plan my day
        </Link>
      </div>

      <footer className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 gap-y-3.5 p-6 py-7">
        <img src="/logo-light.svg" alt="MealAI" className="h-9 w-[145px]" />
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
      </footer>
    </section>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

// Each meal has its own time of day: the sky, its clouds and three rows of hills.
const MEALS = [
  {
    label: "Breakfast",
    name: "Egg and tofu bowl",
    kcal: 390,
    image: "/images/bowl.webp",
    imageClass: "-left-[6%] -top-[6%] size-[112%]",
    tilt: "translateY(3%) rotate(-10deg)",
    sky: "linear-gradient(180deg, #7DB4EC 0%, #A9CFF3 26%, #DCE8F2 46%, #FBE3CD 62%, #F9CFB2 76%)",
    cloud: "rgba(255,255,255,0.75)",
    far: ["#E9BFB4", "#F3D5C4"],
    mid: ["#F0B98A", "#F8DEC0"],
    near: ["#C9D79A", "#EAF0D2"],
  },
  {
    label: "Lunch",
    name: "Chickpea and avocado plate",
    kcal: 410,
    image: "/images/plate.webp",
    imageClass: "left-0 top-0 size-full",
    tilt: "translateY(-1%) rotate(0deg)",
    sky: "linear-gradient(180deg, #5FA6EC 0%, #93C5F4 32%, #CDE4F8 56%, #EEF6FA 76%)",
    cloud: "rgba(255,255,255,0.9)",
    far: ["#A8CBDC", "#CFE3E4"],
    mid: ["#A9CD84", "#D7E8B8"],
    near: ["#8FBF5A", "#D5E8B4"],
  },
  {
    label: "Dinner",
    name: "Grilled salmon",
    kcal: 480,
    image: "/images/salmon.webp",
    imageClass: "left-0 top-0 size-full",
    tilt: "translateY(3%) rotate(6deg)",
    sky: "linear-gradient(180deg, #1F2C66 0%, #3E4C96 28%, #7C6FB0 48%, #DE8F97 64%, #F9BE93 78%)",
    cloud: "rgba(226,160,190,0.4)",
    far: ["#8A6BA3", "#B98AAE"],
    mid: ["#5D5599", "#8F7DB5"],
    near: ["#353F80", "#7F86B8"],
  },
];

const CLOUDS = [
  "left-[4%] top-[330px] h-[90px] w-[34%] blur-[34px]",
  "-left-[6%] top-[410px] h-[70px] w-[30%] blur-[28px]",
  "-right-[4%] top-[260px] h-[100px] w-[36%] blur-[38px]",
  "right-[8%] top-[470px] h-[60px] w-[24%] blur-[26px]",
];

const FADE = "transition-opacity duration-[1100ms] ease-[ease]";

function Hills({ meal, index }: { meal: (typeof MEALS)[number]; index: number }) {
  const id = (row: string) => `hill-${row}-${index}`;
  return (
    <>
      <defs>
        <linearGradient id={id("far")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={meal.far[0]} />
          <stop offset="0.7" stopColor={meal.far[1]} />
        </linearGradient>
        <linearGradient id={id("mid")} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={meal.mid[0]} />
          <stop offset="0.75" stopColor={meal.mid[1]} />
        </linearGradient>
        <linearGradient id={id("near")} x1="0" y1="0" x2="-0.2" y2="1">
          <stop offset="0" stopColor={meal.near[0]} />
          <stop offset="0.7" stopColor={meal.near[1]} />
        </linearGradient>
      </defs>
      <path
        d="M-40 42L0 40C200 26 400 64 560 102S880 118 1040 82 1290 14 1440 34L1480 40V420H-40Z"
        fill={`url(#${id("far")})`}
        className="blur-[3px]"
      />
      <path
        d="M-40 124L0 118C190 92 420 128 640 162S1010 178 1180 134 1370 88 1440 92L1480 94V420H-40Z"
        fill={`url(#${id("mid")})`}
        className="blur-[2px]"
      />
      <path d="M0 236C230 262 470 216 720 196S1210 196 1440 244V380H0Z" fill={`url(#${id("near")})`} />
    </>
  );
}

export function Hero() {
  const [active, setActive] = useState(0);
  const meal = MEALS[active];
  const isNight = active === 2;
  const [firstLoaded, setFirstLoaded] = useState(false); // the other two plates wait for the one on show

  // As the page scrolls, the headline lifts away. The plate stays where it is.
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const textY = useTransform(scrollY, [60, 620], [0, -70]);
  const textOpacity = useTransform(scrollY, [60, 620], [1, 0.2]);

  return (
    // As tall as the window, so the meal buttons are in view before any scrolling
    <section
      id="top"
      className="relative h-(--hero) overflow-hidden [--hero:clamp(620px,100svh,1000px)] max-[360px]:[--hero:clamp(800px,100svh,1000px)]"
    >
      {MEALS.map((m, i) => (
        <div
          key={m.label}
          aria-hidden
          className={`absolute inset-0 ${FADE}`}
          style={{ background: m.sky, opacity: i === active ? 1 : 0 }}
        >
          {CLOUDS.map((cloud) => (
            <div key={cloud} className={`absolute rounded-[50%] ${cloud}`} style={{ background: m.cloud }} />
          ))}
        </div>
      ))}

      {/* Ends where the hills begin to cover the plate */}
      <div
        className={`relative isolate flex h-[calc(var(--hero)-165px)] flex-col transition-colors duration-[900ms] ease-[ease] ${isNight ? "text-white" : "text-ink"}`}
      >
        <header className="relative z-1 mx-auto grid w-full max-w-[1240px] grid-cols-[1fr_auto_1fr] items-center gap-6 px-6 py-3 text-base font-medium max-[760px]:grid-cols-[1fr_auto]">
          <a href="#top" aria-label="MealAI home" className="flex h-10 items-center justify-self-start">
            <img src={isNight ? "/logo-light.svg" : "/logo.svg"} alt="" className="h-[30px] w-[121px]" />
          </a>
          <nav aria-label="Main" className="flex gap-8 max-[760px]:hidden">
            <a className="link" href="#features">
              Features
            </a>
            <a className="link" href="#recipes">
              Recipes
            </a>
          </nav>
          <Link to="/login" className="btn btn-light min-h-10 justify-self-end rounded-[20px] px-[18px] whitespace-nowrap">
            Sign in
          </Link>
        </header>

        <motion.div
          className="relative z-1 mx-auto flex max-w-[1100px] flex-col items-center gap-[clamp(14px,2.4svh,22px)] px-6 pt-[clamp(18px,4.2svh,60px)] text-center"
          style={still ? undefined : { y: textY, opacity: textOpacity }}
        >
          <h1 className="text-[clamp(46px,min(6.3vw,10.4svh),90px)] leading-none font-medium tracking-[-0.045em] text-balance">
            Plan what you’ll eat today.
          </h1>
          <p className="text-xl leading-[1.45] text-balance">
            Pick recipes or have AI write one, and see the day’s calories.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1.5">
            <Link to="/login" className="btn btn-dark btn-lg max-[480px]:px-5 max-[480px]:text-base">
              Plan my day
            </Link>
            <a href="#features" className="btn btn-light btn-lg max-[480px]:px-5 max-[480px]:text-base">
              See how it works
            </a>
          </div>
        </motion.div>

        {/* The plate is sized from the space left here, so three quarters of it always show above the hills */}
        <div className="relative mt-6 min-h-0 flex-1 [container-type:size]">
          <div className="absolute bottom-[calc(var(--sun)*-0.23)] left-1/2 -ml-[calc(var(--sun)/2)] aspect-square w-(--sun) [--sun:min(130cqh,92cqw,580px)]">
            <div
              className="absolute inset-0 transition-transform duration-[1300ms] ease-[cubic-bezier(.3,.7,.2,1)]"
              style={{ transform: meal.tilt }}
            >
              <div className="absolute inset-0 animate-[sunrise_1.5s_cubic-bezier(.2,.8,.2,1)]">
                <div
                  aria-hidden
                  className="absolute -inset-[34%] rounded-full bg-[radial-gradient(circle,rgba(255,247,226,0.95)_38%,rgba(255,238,205,0.45)_54%,rgba(255,238,205,0)_70%)]"
                />
                {MEALS.map((m, i) => (
                  <img
                    key={m.label}
                    src={i === 0 || i === active || firstLoaded ? m.image : undefined}
                    onLoad={() => setFirstLoaded(true)}
                    onError={() => setFirstLoaded(true)}
                    alt={i === active ? `${m.name}, seen from above` : ""}
                    className={`absolute max-w-none ${m.imageClass} ${FADE}`}
                    style={{ opacity: i === active ? 1 : 0 }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {MEALS.map((m, i) => (
        <svg
          key={m.label}
          aria-hidden
          viewBox="0 0 1440 380"
          preserveAspectRatio="none"
          className={`absolute bottom-0 left-0 h-[230px] w-full ${FADE}`}
          style={{ opacity: i === active ? 1 : 0 }}
        >
          <Hills meal={m} index={i} />
        </svg>
      ))}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[calc(var(--hero)*0.19)] bg-[linear-gradient(to_top,#FFFFFF_6%,rgba(255,255,255,0.72)_38%,rgba(255,255,255,0))]"
      />

      <div className="absolute bottom-7 left-1/2 flex w-[min(440px,92vw)] -translate-x-1/2 flex-col gap-3 rounded-[30px] bg-white px-2 pt-4 pb-2 shadow-[0_12px_32px_-16px_rgba(32,52,92,0.4)]">
        <div aria-live="polite" className="flex items-baseline justify-between gap-4 px-4">
          <strong className="text-lg leading-[27px] font-semibold tracking-[-0.02em]">{meal.name}</strong>
          <span className="flex-none text-base text-ink-muted">{meal.kcal} kcal</span>
        </div>
        <div role="group" aria-label="Choose a meal" className="grid grid-cols-3 gap-1 rounded-[22px] bg-mist p-1">
          {MEALS.map((m, i) => (
            <button
              key={m.label}
              type="button"
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`min-h-[46px] cursor-pointer rounded-[18px] text-base font-medium transition-colors duration-300 ease-[ease] ${
                i === active ? "bg-ink text-white" : "text-ink-tab hover:bg-mist-hover"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

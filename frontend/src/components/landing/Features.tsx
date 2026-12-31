import { useRef, useState, type RefObject } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Reveal } from "../Reveal";

const DAY = [
  { name: "Egg and tofu bowl", meal: "Breakfast", kcal: 390, image: "/images/bowl.webp", size: "size-[68px]" },
  { name: "Chickpea and avocado plate", meal: "Lunch", kcal: 410, image: "/images/plate.webp", size: "m-1 size-[60px]" },
  { name: "Grilled salmon", meal: "Dinner", kcal: 480, image: "/images/salmon.webp", size: "m-1 size-[60px]" },
];

const MACROS = [
  ["87 g", "protein"],
  ["104 g", "carbs"],
  ["57 g", "fat"],
];

// Each meal's share of the ring, in the same order as DAY.
const ARCS = [
  { color: "var(--color-breakfast-dot)", length: 163.5, turn: 0 },
  { color: "var(--color-lunch-dot)", length: 172, turn: 109.7 },
  { color: "var(--color-dinner-dot)", length: 202.5, turn: 225 },
];

const PHOTOS: { name: string; image: string; position?: string; range: [number, number] }[] = [
  { name: "Spaghetti carbonara", image: "/images/carbonara.webp", range: [0, 0.7] },
  { name: "Chickpea tacos", image: "/images/tacos.webp", position: "40% 80%", range: [0.08, 0.8] },
  { name: "Chicken curry", image: "/images/curry.webp", range: [0.16, 0.9] },
  { name: "Banana maple pancakes", image: "/images/pancakes.webp", position: "55% 72%", range: [0.24, 1] },
];

const CARD_TITLE = "text-[26px] leading-[1.12] font-medium tracking-[-0.035em]";

function CalorieRing() {
  const ref = useRef<SVGSVGElement>(null);
  const still = useReducedMotion();
  // Draws while the ring's top edge travels from 80px to 266px above the bottom of the window.
  const { scrollYProgress } = useScroll({
    target: ref as unknown as RefObject<HTMLElement | null>,
    offset: ["80px end", "266px end"],
  });
  const strokeDashoffset = useTransform(scrollYProgress, [0, 1], [553, 0]);

  return (
    <div className="relative aspect-square w-[196px] flex-none">
      <svg
        ref={ref}
        role="img"
        aria-label="1,280 kcal, split across three meals"
        viewBox="0 0 200 200"
        className="block w-full -rotate-90"
      >
        <circle cx="100" cy="100" r="88" fill="none" stroke="#DCE6F1" strokeWidth="16" />
        <motion.g strokeWidth="16" fill="none" style={still ? undefined : { strokeDashoffset }}>
          {ARCS.map((arc) => (
            <circle
              key={arc.turn}
              cx="100"
              cy="100"
              r="88"
              stroke={arc.color}
              strokeDasharray={`${arc.length} 600`}
              transform={`rotate(${arc.turn} 100 100)`}
            />
          ))}
        </motion.g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-[1.15]">
        <strong className="text-4xl leading-[1.15] font-medium tracking-[-0.045em]">1,280</strong>
        <span className="text-[15px] text-ink-muted">calories today</span>
      </div>
    </div>
  );
}

function ShareCard() {
  const [isPublic, setIsPublic] = useState(true);
  return (
    <div className="flex flex-col gap-3 rounded-[28px] bg-white p-2.5 text-ink">
      <img
        src="/images/falafel.webp"
        alt="Falafel and herb plate"
        loading="lazy"
        className="h-[126px] w-full rounded-[20px] object-cover object-[45%_60%]"
      />
      <div className="flex items-center justify-between gap-3 pr-1.5 pb-1.5 pl-2">
        <strong className="leading-tight font-semibold tracking-[-0.015em]">
          Falafel and herb plate
          <span className="block text-base leading-tight font-normal text-ink-muted">{isPublic ? "Public" : "Private"}</span>
        </strong>
        <button
          type="button"
          role="switch"
          aria-checked={isPublic}
          aria-label="Make public"
          onClick={() => setIsPublic((v) => !v)}
          className={`h-11 w-[68px] flex-none cursor-pointer rounded-[22px] p-[5px] transition-colors duration-300 ease-[ease] ${
            isPublic ? "bg-leaf" : "bg-[#8A9A90]"
          }`}
        >
          <span
            className={`block size-[34px] rounded-full bg-white transition-transform duration-[350ms] ease-[cubic-bezier(.3,.9,.3,1)] ${
              isPublic ? "translate-x-6" : ""
            }`}
          />
        </button>
      </div>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-[1240px] px-6 pt-[110px] pb-[130px]">
      <Reveal
        as="h2"
        className="mx-auto mb-14 max-w-[700px] text-center text-[clamp(36px,4.3vw,60px)] leading-[1.04] font-medium tracking-[-0.045em] text-balance"
      >
        One less thing to think about, three times a day.
      </Reveal>

      <div className="grid grid-cols-12 gap-[18px] *:col-span-12">
        <Reveal
          as="article"
          className="relative flex min-h-[640px] flex-col justify-between gap-9 overflow-hidden rounded-[36px] bg-[linear-gradient(180deg,#A9CEF3_0%,#D6E6F5_46%,#FCE6D2_100%)] min-[980px]:col-span-7! min-[980px]:row-span-2"
        >
          <div className="max-w-[532px] px-9 pt-9">
            <h3 className="text-[32px] leading-[1.1] font-medium tracking-[-0.035em] text-balance">
              Your whole day on one page
            </h3>
            <p className="mt-3 text-[#2F443B]">
              Breakfast, lunch and dinner sit side by side, so nothing is left to decide at 6 pm.
            </p>
          </div>
          <div className="mx-[clamp(16px,4vw,56px)] rounded-t-[28px] bg-white px-[26px] pt-[26px] pb-3 shadow-[0_-10px_60px_-20px_rgba(60,80,120,0.35)]">
            <div className="flex items-baseline justify-between gap-4 pb-3">
              <strong className="text-[22px] leading-[33px] font-semibold tracking-[-0.03em]">Thursday</strong>
              <span className="text-ink-muted">1,280 kcal</span>
            </div>
            {DAY.map((d) => (
              <div key={d.meal} className="flex items-center gap-4 border-t border-line py-[13px]">
                <img src={d.image} alt="" loading="lazy" className={d.size} />
                <div className="min-w-0 flex-1">
                  <strong className="block font-semibold tracking-[-0.015em]">{d.name}</strong>
                  <span className="text-base text-ink-muted">{d.meal}</span>
                </div>
                <span className="flex-none text-ink-muted">{d.kcal}</span>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal
          as="article"
          className="flex min-h-[311px] flex-wrap items-center justify-between gap-6 rounded-[36px] bg-mist p-8 min-[980px]:col-span-5!"
        >
          <div className="flex shrink basis-[200px] flex-col justify-between gap-5 self-stretch">
            <h3 className={CARD_TITLE}>The counting is done for you</h3>
            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 tabular-nums">
              {MACROS.map(([amount, label]) => (
                <div key={label} className="contents">
                  <strong className="font-semibold">{amount}</strong>
                  <span className="text-ink-muted">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <CalorieRing />
        </Reveal>

        <Reveal
          as="article"
          className="flex min-h-[311px] flex-col justify-between gap-6 rounded-[36px] bg-[#E6F2D0] p-8 min-[980px]:col-span-5!"
        >
          <h3 className={`max-w-[340px] ${CARD_TITLE}`}>Say what’s in the fridge, get a recipe back</h3>
          <div className="flex flex-col gap-2.5">
            <p className="self-end rounded-[22px] rounded-br-md bg-ink px-[18px] py-3 text-white">
              Rice, broccoli, two eggs
            </p>
            <div className="self-start rounded-[22px] rounded-bl-md bg-white px-[18px] py-3.5">
              <strong className="block font-semibold tracking-[-0.015em]">Broccoli egg fried rice</strong>
              <span className="text-base text-ink-muted">Start with the rice, cold from the fridge.</span>
            </div>
          </div>
        </Reveal>

        <Reveal
          as="article"
          className="flex min-h-[420px] flex-col justify-between gap-7 rounded-[36px] bg-[linear-gradient(180deg,#24346F_0%,#5A62A6_62%,#E5A79B_100%)] p-8 text-white min-[980px]:col-span-4!"
        >
          <div>
            <h3 className={CARD_TITLE}>Keep it secret, or share it</h3>
            <p className="mt-2.5 text-[#E3E7F7]">
              Recipes you create start with you. Make one public when it’s too good to keep.
            </p>
          </div>
          <ShareCard />
        </Reveal>

        <Reveal
          as="article"
          id="recipes"
          className="flex min-h-[420px] flex-col justify-between gap-7 overflow-hidden rounded-[36px] bg-breakfast min-[980px]:col-span-8!"
        >
          <div className="flex items-end justify-between gap-x-10 gap-y-3 px-8 pt-8 max-[760px]:flex-col max-[760px]:items-start">
            <h3 className={`max-w-[300px] ${CARD_TITLE}`}>A recipe book worth opening</h3>
            <p className="max-w-[290px] text-[#4B4A40]">
              Search by dish or ingredient, then add it straight to a meal.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-3.5 px-8 max-[760px]:grid-cols-2 max-[760px]:*:nth-[n+3]:hidden">
            {PHOTOS.map((photo) => (
              <Reveal key={photo.name} range={photo.range}>
                <img
                  src={photo.image}
                  alt={photo.name}
                  loading="lazy"
                  className="h-[286px] w-full rounded-t-[22px] object-cover"
                  style={{ objectPosition: photo.position }}
                />
              </Reveal>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

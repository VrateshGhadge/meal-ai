import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Count } from "../../stageshow";
import { Reveal } from "../Reveal";
import { Switch } from "../Switch";
import { DayDemo } from "./DayDemo";
import { FridgeDemo } from "./FridgeDemo";

const TITLE = "text-[26px] leading-[1.12] font-medium tracking-[-0.035em] text-balance";
const ARRIVE = [0.25, 0.8, 0.25, 1] as const;

type TileProps = { id?: string; order: number; className: string; children: ReactNode };

/** One tile. It rises into place once, a moment after the tile before it. */
function Tile({ id, order, className, children }: TileProps) {
  const still = useReducedMotion();
  return (
    <motion.article
      id={id}
      initial={still ? false : { opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.9, delay: order * 0.1, ease: ARRIVE }}
      className={`relative min-w-0 scroll-mt-24 overflow-hidden rounded-[36px] ${className}`}
    >
      {children}
    </motion.article>
  );
}

// Shares of the ring (553 long), with a small gap after each.
const MACROS = [
  { label: "protein", grams: 87, color: "#5E9A22", length: 189, turn: 0 },
  { label: "carbs", grams: 104, color: "#F2A065", length: 227, turn: 126.3 },
  { label: "fat", grams: 57, color: "#14271F", length: 122, turn: 277.3 },
];

function MacroRing() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const seen = useInView(ref, { once: true, amount: 0.6 }) || !!still;
  return (
    <div ref={ref} className="flex flex-1 flex-col items-center justify-center gap-7">
      <div className="relative aspect-square w-full max-w-[268px]">
        <svg aria-hidden viewBox="0 0 200 200" className="block w-full -rotate-90">
          <circle cx="100" cy="100" r="88" fill="none" stroke="#F4D9C2" strokeWidth="17" />
          <g
            strokeWidth="17"
            fill="none"
            style={{
              strokeDashoffset: seen ? 0 : 553,
              transition: still ? undefined : "stroke-dashoffset 1.5s cubic-bezier(.45,0,.1,1) .2s",
            }}
          >
            {MACROS.map(({ label, color, length, turn }) => (
              <circle
                key={label}
                cx="100"
                cy="100"
                r="88"
                stroke={color}
                strokeDasharray={`${length} 600`}
                transform={`rotate(${turn} 100 100)`}
              />
            ))}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <strong className="text-[64px] leading-none font-medium tracking-[-0.05em]">
            <Count value={seen ? 87 : 0} format={(n) => `${Math.round(n)} g`} duration={1300} />
          </strong>
          <span className="mt-1.5 text-[#4B4A40]">protein today</span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-1">
        {MACROS.slice(1).map(({ label, grams, color }) => (
          <span key={label} className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
            {grams} g {label}
          </span>
        ))}
      </div>
    </div>
  );
}

const PHOTOS = [
  [
    { name: "Spaghetti carbonara", image: "/images/carbonara.webp", className: "h-[150px]" },
    { name: "Banana maple pancakes", image: "/images/pancakes.webp", className: "h-[230px] object-[55%_72%]" },
  ],
  [
    { name: "Chickpea tacos", image: "/images/tacos.webp", className: "h-[200px] object-[40%_80%]" },
    { name: "Chicken curry", image: "/images/curry.webp", className: "h-[180px]" },
  ],
];

/** Two columns of photos that slide up at different speeds and run off the tile. */
function PhotoWall() {
  const still = useReducedMotion();
  return (
    <div className="grid h-[300px] grid-cols-2 gap-3 px-7">
      {PHOTOS.map((column, i) => (
        <motion.div
          key={i}
          initial={still ? false : { y: 90 + i * 90 }}
          whileInView={{ y: i * 28 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.3, delay: 0.15, ease: ARRIVE }}
          className="flex flex-col gap-3"
        >
          {column.map(({ name, image, className }) => (
            <img
              key={name}
              src={image}
              alt={name}
              loading="lazy"
              className={`w-full flex-none rounded-[22px] object-cover ${className}`}
            />
          ))}
        </motion.div>
      ))}
    </div>
  );
}

/** A recipe with a working switch. It turns itself on once, unless the visitor gets there first. */
function ShareCard() {
  const [isPublic, setIsPublic] = useState(false);
  const touched = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.8 });

  useEffect(() => {
    if (!seen) return;
    const timer = setTimeout(() => {
      if (!touched.current) setIsPublic(true);
    }, 1400);
    return () => clearTimeout(timer);
  }, [seen]);

  return (
    <div ref={ref} className="mx-7 mb-7 flex flex-col gap-3 rounded-[28px] bg-white p-2.5 text-ink">
      <img
        src="/images/falafel.webp"
        alt="Falafel and herb plate"
        loading="lazy"
        className="h-[168px] w-full rounded-[20px] object-cover object-[45%_60%]"
      />
      <div className="flex items-center justify-between gap-3 pr-1.5 pb-1.5 pl-2">
        <strong className="leading-tight font-semibold tracking-[-0.015em]">
          Falafel and herb plate
          <span className="block text-base leading-tight font-normal text-ink-muted">
            {isPublic ? "Public" : "Private"}
          </span>
        </strong>
        <Switch
          on={isPublic}
          label="Make public"
          onChange={(on) => {
            touched.current = true;
            setIsPublic(on);
          }}
        />
      </div>
    </div>
  );
}

const SMALL = "flex flex-col justify-between gap-7 min-[980px]:col-span-4";

/** The features as a bento grid. The large tile leads; the others each move once. */
export function FeaturesBento() {
  return (
    <section id="features" className="mx-auto max-w-[1240px] px-6 pt-[110px] pb-[130px] max-[480px]:px-4">
      <Reveal
        as="h2"
        className="mx-auto mb-14 max-w-[700px] text-center text-[clamp(36px,4.3vw,60px)] leading-[1.04] font-medium tracking-[-0.045em] text-balance"
      >
        Plan your meals and see what’s in them.
      </Reveal>

      <div className="grid grid-cols-1 gap-[18px] min-[640px]:grid-cols-2 min-[980px]:grid-cols-12">
        <Tile
          order={0}
          className="bg-[linear-gradient(180deg,#A9CEF3_0%,#D6E6F5_46%,#FCE6D2_100%)] min-[640px]:col-span-2 min-[980px]:col-span-8"
        >
          <DayDemo>
            <h3 className="text-[32px] leading-[1.1] font-medium tracking-[-0.035em] text-balance">
              Your whole day on one page
            </h3>
            <p className="mt-3 text-balance text-[#2F443B]">Add a recipe to breakfast, lunch or dinner.</p>
          </DayDemo>
        </Tile>

        <Tile order={1} className="flex flex-col gap-7 bg-breakfast p-7 pt-8 min-[980px]:col-span-4">
          <h3 className={TITLE}>Protein, carbs and fat, added up</h3>
          <MacroRing />
        </Tile>

        <Tile order={0} className={`bg-[#E6F2D0] ${SMALL}`}>
          <h3 className={`px-7 pt-8 ${TITLE}`}>Say what’s in the fridge, get a recipe back</h3>
          <FridgeDemo />
        </Tile>

        <Tile order={1} id="recipes" className={`bg-mist ${SMALL}`}>
          <div className="px-7 pt-8">
            <h3 className={TITLE}>Search the recipe book</h3>
            <p className="mt-2.5 text-balance text-ink-muted">Look for a dish, or for an ingredient you want to use.</p>
          </div>
          <PhotoWall />
        </Tile>

        <Tile
          order={2}
          className={`bg-[linear-gradient(180deg,#24346F_0%,#5A62A6_62%,#E5A79B_100%)] text-white ${SMALL}`}
        >
          <div className="px-7 pt-8">
            <h3 className={TITLE}>Keep a recipe private, or share it</h3>
            <p className="mt-2.5 text-balance text-[#E3E7F7]">New recipes are private. Make one public and everyone on MealAI can see it.</p>
          </div>
          <ShareCard />
        </Tile>
      </div>
    </section>
  );
}

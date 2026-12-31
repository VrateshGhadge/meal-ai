import { useId } from "react";

export type TimeOfDay = "morning" | "day" | "evening";

const SKIES: Record<TimeOfDay, { sky: string; cloud: string; hills: [string, string][] }> = {
  morning: {
    sky: "linear-gradient(180deg, #7DB4EC 0%, #A9CFF3 26%, #DCE8F2 50%, #FBE3CD 72%, #F9CFB2 100%)",
    cloud: "rgba(255,255,255,0.75)",
    hills: [["#E9BFB4", "#F3D5C4"], ["#F0B98A", "#F8DEC0"], ["#C9D79A", "#EAF0D2"]],
  },
  day: {
    sky: "linear-gradient(180deg, #5FA6EC 0%, #93C5F4 36%, #CDE4F8 66%, #EEF6FA 100%)",
    cloud: "rgba(255,255,255,0.9)",
    hills: [["#A8CBDC", "#CFE3E4"], ["#A9CD84", "#D7E8B8"], ["#8FBF5A", "#D5E8B4"]],
  },
  evening: {
    sky: "linear-gradient(180deg, #1F2C66 0%, #3E4C96 30%, #7C6FB0 56%, #DE8F97 80%, #F9BE93 100%)",
    cloud: "rgba(226,160,190,0.4)",
    hills: [["#8A6BA3", "#B98AAE"], ["#5D5599", "#8F7DB5"], ["#353F80", "#7F86B8"]],
  },
};

const CLOUDS = [
  "left-[3%] top-[22%] h-[11%] w-[32%] blur-[30px]",
  "right-[-2%] top-[12%] h-[13%] w-[34%] blur-[34px]",
  "right-[12%] top-[44%] h-[8%] w-[22%] blur-[24px]",
];

// Three rows of hills, back to front.
const HILLS = [
  { path: "M-40 42L0 40C200 26 400 64 560 102S880 118 1040 82 1290 14 1440 34L1480 40V420H-40Z", blur: "blur-[3px]" },
  { path: "M-40 124L0 118C190 92 420 128 640 162S1010 178 1180 134 1370 88 1440 92L1480 94V420H-40Z", blur: "blur-[2px]" },
  { path: "M0 236C230 262 470 216 720 196S1210 196 1440 244V380H0Z", blur: "" },
];

const FADE = "transition-opacity duration-[1100ms] ease-[ease]";

type Props = { time: TimeOfDay; shown?: boolean };

/** A sky with drifting clouds that fills its parent. Fades when `shown` changes. */
export function Sky({ time, shown = true }: Props) {
  const { sky, cloud } = SKIES[time];
  return (
    <div aria-hidden className={`absolute inset-0 ${FADE}`} style={{ background: sky, opacity: shown ? 1 : 0 }}>
      <div className="absolute inset-0 animate-drift">
        {CLOUDS.map((position) => (
          <div key={position} className={`absolute rounded-[50%] ${position}`} style={{ background: cloud }} />
        ))}
      </div>
    </div>
  );
}

/** The hills along the bottom of a sky. Set the height with `className`. */
export function Hills({ time, shown = true, className }: Props & { className: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 380"
      preserveAspectRatio="none"
      className={`absolute bottom-0 left-0 w-full ${FADE} ${className}`}
      style={{ opacity: shown ? 1 : 0 }}
    >
      <defs>
        {SKIES[time].hills.map(([top, bottom], i) => (
          <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={top} />
            <stop offset="1" stopColor={bottom} />
          </linearGradient>
        ))}
      </defs>
      {HILLS.map((hill, i) => (
        <path key={i} d={hill.path} fill={`url(#${id}${i})`} className={hill.blur} />
      ))}
    </svg>
  );
}

import type { ReactNode } from "react";
import { Count, Fly, Stage, States, type Act } from "../../stageshow";
import { MEALS } from "../../lib/meals";
import { useWidth } from "./useWidth";

type Scene = { added: boolean; flying: boolean; landed: boolean };

const OPEN: Scene = { added: false, flying: false, landed: false };
const PLANNED: Scene = { added: true, flying: false, landed: true };

const PLANNED_MEALS: Record<string, { name: string; kcal: number; image: string }> = {
  breakfast: { name: "Egg and tofu bowl", kcal: 390, image: "/images/bowl-480.webp" },
  lunch: { name: "Chickpea plate", kcal: 410, image: "/images/plate-480.webp" },
  dinner: { name: "Grilled salmon", kcal: 480, image: "/images/salmon-480.webp" },
};

/** Salmon is added to dinner, the total goes up, and it is taken off again. */
async function planDinner(a: Act<Scene>) {
  await a.wait(1100);
  await a.click({ at: "add", x: 0.84, y: 0.7 });
  await a.set({ added: true, flying: true });
  await a.wait(860);
  await a.snap({ flying: false, landed: true });
  await a.wait(900);
  a.mark("planned");
  await a.move("rest");
  await a.wait(2100);
  await a.click({ at: "remove", x: 0.7, y: 0.75 });
  await a.set({ added: false, landed: false });
  await a.wait(700);
  await a.move("rest");
  await a.wait(200);
}

const WIDE_FROM = 700;
const WIDE_HEIGHT = 520;
const COMPACT_HEIGHT = 424;

function EmptyPlate() {
  return (
    <div className="size-full rounded-full bg-[#FFFDF8] p-[15%] shadow-[0_8px_20px_-10px_rgba(60,70,120,0.4)]">
      <div className="size-full rounded-full bg-[#F8F4EC] shadow-[inset_2px_3px_8px_rgba(90,80,70,0.2)]" />
    </div>
  );
}

/** The dinner plate: empty, or with the salmon on it once it has landed. */
function DinnerPlate({ landed }: { landed: boolean }) {
  return (
    <div data-target="slot" className="relative size-full">
      <EmptyPlate />
      <img
        src={PLANNED_MEALS.dinner.image}
        alt=""
        className={`absolute inset-0 size-full ${
          landed ? "" : "scale-90 opacity-0 transition-[opacity,scale] duration-300 ease-out"
        }`}
      />
    </div>
  );
}

function RemoveLink({ shown }: { shown: boolean }) {
  return (
    <div
      data-target="remove"
      data-cursor="hand"
      className={`rounded-[14px] px-2.5 py-1 text-[15px] leading-5 text-ink-muted transition-[opacity,background-color] duration-200 data-hover:bg-white/80 ${
        shown ? "" : "opacity-0"
      }`}
    >
      Remove
    </div>
  );
}

function DinnerText({ landed, start }: { landed: boolean; start?: boolean }) {
  const meal = PLANNED_MEALS.dinner;
  const line = `flex flex-col ${start ? "items-start" : "items-center"}`;
  return (
    <States
      value={landed ? "planned" : "open"}
      align={start ? "start" : "center"}
      states={{
        open: (
          <span className={line}>
            <MealText name="Nothing here yet" detail="Pick a recipe" />
          </span>
        ),
        planned: (
          <span className={line}>
            <MealText name={meal.name} detail={`${meal.kcal} kcal`} />
          </span>
        ),
      }}
    />
  );
}

function MealText({ name, detail }: { name: string; detail: string }) {
  return (
    <>
      <span className="block max-w-full truncate text-base leading-6 font-semibold tracking-[-0.015em]">{name}</span>
      <span className="block text-[15px] leading-[22px] text-ink-muted tabular-nums">{detail}</span>
    </>
  );
}

function RecipeCard({ scene, compact }: { scene: Scene; compact: boolean }) {
  const meal = PLANNED_MEALS.dinner;
  const button = (
    <div
      data-target="add"
      data-cursor="hand"
      className={`flex h-11 flex-none items-center justify-center rounded-[22px] text-base font-medium transition-[background-color,color,scale] duration-200 data-pressed:scale-[.97] ${
        compact ? "w-[92px]" : "w-full"
      } ${scene.added ? "bg-[#E6F2D0] text-[#35590F]" : "bg-ink text-white data-hover:bg-ink-hover"}`}
    >
      <States
        value={scene.added ? "added" : "add"}
        states={{ add: compact ? "Add" : "Add to dinner", added: "Added" }}
      />
    </div>
  );
  return (
    <div
      className={`absolute z-10 rounded-[28px] bg-white p-3 shadow-[0_24px_50px_-20px_rgba(32,52,92,0.5)] ${
        compact ? "inset-x-3 top-0 flex items-center gap-3" : "top-9 right-9 w-[284px]"
      }`}
    >
      <div className={`flex min-w-0 flex-1 items-center gap-3.5 ${compact ? "" : "mb-3"}`}>
        <img data-target="salmon" src={meal.image} alt="" className={`flex-none ${compact ? "size-14" : "size-20"}`} />
        <div className="min-w-0">
          <MealText name={meal.name} detail={`${meal.kcal} kcal`} />
        </div>
      </div>
      {button}
    </div>
  );
}

function Board({ scene, compact }: { scene: Scene; compact: boolean }) {
  return (
    <div
      className={`absolute -bottom-28 rounded-t-[32px] bg-white shadow-[0_-10px_60px_-20px_rgba(60,80,120,0.35)] ${
        compact ? "inset-x-6 top-[58px] px-2.5 pt-10" : "inset-x-9 top-[176px] px-3.5 pt-3.5"
      }`}
    >
      <div className={`flex items-baseline gap-3 pb-3.5 ${compact ? "justify-between px-2.5" : "px-3 pt-1"}`}>
        <span className="text-[22px] leading-[30px] font-semibold tracking-[-0.03em]">Thursday</span>
        <span className="flex items-baseline gap-1.5 text-ink-muted">
          <Count value={scene.landed ? 1280 : 800} className="font-medium text-ink" /> kcal
        </span>
      </div>

      <div className={compact ? "flex flex-col gap-2" : "grid grid-cols-3 gap-2.5"}>
        {MEALS.map(({ type, label, tint, dot }) => {
          const meal = PLANNED_MEALS[type];
          const isDinner = type === "dinner";
          const plate: ReactNode = isDinner ? (
            <DinnerPlate landed={scene.landed} />
          ) : (
            <img src={meal.image} alt="" className="size-full" />
          );
          if (compact) {
            return (
              <div key={type} className={`flex h-20 items-center gap-3 rounded-3xl px-3 ${tint}`}>
                <div className="size-14 flex-none">{plate}</div>
                <div className="min-w-0 flex-1 text-left">
                  {isDinner ? (
                    <DinnerText landed={scene.landed} start />
                  ) : (
                    <MealText name={meal.name} detail={`${meal.kcal} kcal`} />
                  )}
                </div>
                {isDinner && <RemoveLink shown={scene.landed} />}
              </div>
            );
          }
          return (
            <div key={type} className={`flex h-[360px] min-w-0 flex-col items-center rounded-[26px] p-3 ${tint}`}>
              <div className="flex h-8 w-full items-center gap-2 pl-1.5 font-medium">
                <span className={`size-2.5 flex-none rounded-full ${dot}`} />
                <span className="flex-1">{label}</span>
                {isDinner && <RemoveLink shown={scene.landed} />}
              </div>
              <div className="my-3 size-[132px] flex-none">{plate}</div>
              <div className="w-full min-w-0 text-center">
                {isDinner ? (
                  <DinnerText landed={scene.landed} />
                ) : (
                  <MealText name={meal.name} detail={`${meal.kcal} kcal`} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The large tile: the Today board, with a cursor that plans dinner. */
export function DayDemo({ children }: { children: ReactNode }) {
  const [ref, width] = useWidth<HTMLDivElement>(780);
  const wide = width >= WIDE_FROM;

  return (
    <div ref={ref} className="relative flex h-full flex-col justify-between gap-7">
      <div className={wide ? "absolute top-0 left-0 z-10 max-w-[calc(100%-330px)] p-9" : "px-7 pt-8"}>{children}</div>
      <div aria-hidden className="mt-auto text-ink">
        <Stage<Scene>
          width={width}
          height={WIDE_HEIGHT}
          compact={{ below: WIDE_FROM, width, height: COMPACT_HEIGHT }}
          initial={OPEN}
          poster={PLANNED}
          script={planDinner}
          cursor={{ at: "rest", style: wide ? "real" : "touch" }}
          tokens={{ "--ss-font": "var(--font-sans)" }}
        >
          {(scene, rect, layout) => {
            const compact = layout === "compact";
            const from = rect("salmon");
            return (
              <div className="absolute inset-0 overflow-hidden text-[17px] leading-normal text-ink">
                <Board scene={scene} compact={compact} />
                <RecipeCard scene={scene} compact={compact} />
                {/* Where the cursor waits, clear of the words */}
                <div
                  data-target="rest"
                  className={`absolute size-1 ${compact ? "right-9 bottom-3" : "top-[120px] right-[352px]"}`}
                />
                <Fly from={from} to={rect("slot")} go={scene.flying} duration={820}>
                  <img src={PLANNED_MEALS.dinner.image} alt="" style={{ width: from.width, height: from.height }} />
                </Fly>
              </div>
            );
          }}
        </Stage>
      </div>
    </div>
  );
}

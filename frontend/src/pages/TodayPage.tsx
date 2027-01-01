import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import { Notice } from "../components/Notice";
import { RecipeImage } from "../components/RecipeImage";
import { Reveal } from "../components/Reveal";
import { Hills, Sky } from "../components/Sky";
import { useCountUp } from "../hooks/useCountUp";
import { useTitle } from "../hooks/useTitle";
import { useToast } from "../hooks/useToast";
import { parseMacro, todayISO } from "../lib/format";
import { MEALS } from "../lib/meals";
import type { Meal, MealPlan } from "../lib/types";

type Status = "loading" | "error" | "ready";

const LEAVE_MS = 320;

// Undo can be pressed after leaving this page and coming back, so it talks to the page that's open now.
let addToOpenPage: ((meal: Meal) => void) | null = null;

const caloriesIn = (meals: Meal[]) => meals.reduce((sum, m) => sum + (m.recipeId.nutrition?.calories ?? 0), 0);

const gramsIn = (meals: Meal[], macro: "protein" | "carbs" | "fat") =>
  Math.round(meals.reduce((sum, m) => sum + parseMacro(m.recipeId.nutrition?.[macro]), 0));

/** Says which meals still have nothing planned, like "Lunch and dinner are still open." */
function describeDay(meals: Meal[]): string {
  const open = MEALS.filter(({ type }) => !meals.some((m) => m.mealType === type)).map(({ label }) => label);
  if (open.length === 0) return "All three meals are planned.";
  if (open.length === 3) return "Nothing planned yet.";
  if (open.length === 1) return `${open[0]} is still open.`;
  return `${open[0]} and ${open[1].toLowerCase()} are still open.`;
}

export function TodayPage() {
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [leaving, setLeaving] = useState<string[]>([]);
  const { show } = useToast();
  useTitle("Today");

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await apiRequest<{ data: MealPlan | null }>(`/meal-plans/today?date=${todayISO()}`);
      setPlan(res.data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    addToOpenPage = (meal) =>
      setPlan((p) => p && { ...p, meals: [...p.meals.filter((m) => m._id !== meal._id), meal] });
    return () => {
      addToOpenPage = null;
    };
  }, []);

  const putBack = async (planId: string, meal: Meal) => {
    const { mealType, recipeId } = meal;
    try {
      const res = await apiRequest<{ data: MealPlan }>(`/meal-plans/${planId}/update`, {
        method: "POST",
        body: { mealType, recipeId: recipeId._id },
      });
      addToOpenPage?.(res.data.meals[res.data.meals.length - 1]); // the one just added is last
      show(`${recipeId.title} is back in ${mealType}.`);
    } catch {
      show(`Couldn’t put ${recipeId.title} back.`, "error", {
        label: "Try again",
        onClick: () => putBack(planId, meal),
      });
    }
  };

  const remove = async (meal: Meal, byKeyboard: boolean) => {
    if (!plan) return;
    const { _id, mealType, recipeId } = meal;
    setLeaving((ids) => [...ids, _id]);
    try {
      await Promise.all([
        apiRequest(`/meal-plans/${plan._id}/meals/${_id}`, { method: "DELETE" }),
        new Promise((done) => setTimeout(done, LEAVE_MS)), // let it fade out first
      ]);
      setPlan((p) => p && { ...p, meals: p.meals.filter((m) => m._id !== _id) });
      show(`${recipeId.title} removed.`, "success", {
        label: "Undo",
        onClick: () => putBack(plan._id, meal),
        autoFocus: byKeyboard, // the button that had the focus is gone
      });
    } catch {
      show("Couldn’t remove that meal. Try again.", "error");
    } finally {
      setLeaving((ids) => ids.filter((id) => id !== _id));
    }
  };

  const meals = plan?.meals ?? [];
  const staying = meals.filter((m) => !leaving.includes(m._id));

  return (
    <>
      <div className="grid grid-cols-1 gap-[18px] desktop:grid-cols-12">
        <DayHeader status={status} meals={staying} />
        <Totals status={status} meals={staying} />
      </div>

      {status === "error" ? (
        <Notice title="Today’s meals didn’t load" text="Check your connection, then try again.">
          <button type="button" onClick={load} className="btn btn-dark btn-lg">
            Retry
          </button>
        </Notice>
      ) : (
        <div className="mt-[18px] grid grid-cols-1 items-start gap-[18px] desktop:grid-cols-3">
          {MEALS.map(({ type, label, tint, dot }) => {
            const inSlot = meals.filter((m) => m.mealType === type);
            const calories = caloriesIn(inSlot);
            return (
              <Reveal
                key={type}
                as="section"
                gentle
                aria-label={label}
                className={`flex flex-col gap-2.5 rounded-[36px] p-3.5 ${tint}`}
              >
                <div className="flex items-center justify-between gap-3 px-3 pt-2.5 pb-1.5">
                  <h2 className="flex items-center gap-2.5 text-[26px] leading-[1.12] font-medium tracking-[-0.035em]">
                    <span aria-hidden className={`size-3.5 rounded-full ${dot}`} />
                    {label}
                  </h2>
                  {calories > 0 && <span className="text-ink-tab tabular-nums">{calories.toLocaleString("en-US")} kcal</span>}
                </div>
                {status === "loading" && <div className="skeleton h-32 rounded-[26px] bg-white" />}
                {inSlot.map((meal) => (
                  <MealCard
                    key={meal._id}
                    meal={meal}
                    tint={tint}
                    leaving={leaving.includes(meal._id)}
                    onRemove={(byKeyboard) => remove(meal, byKeyboard)}
                  />
                ))}
                {status === "ready" && inSlot.length === 0 && <EmptySlot type={type} />}
              </Reveal>
            );
          })}
        </div>
      )}
    </>
  );
}

/** The day's name under a morning sky, with today's meals rising over the hills. */
function DayHeader({ status, meals }: { status: Status; meals: Meal[] }) {
  const now = new Date();
  const weekday = now.toLocaleDateString("en-GB", { weekday: "long" });
  const date = now.toLocaleDateString("en-GB", { day: "numeric", month: "long" });

  return (
    <section className="relative min-h-[392px] overflow-hidden rounded-[36px] tablet:min-h-[448px] desktop:col-span-8">
      <Sky time="morning" />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-[98px] flex justify-center gap-[clamp(8px,1.6vw,22px)] px-4 tablet:bottom-[74px] tablet:px-7"
      >
        {meals.slice(0, 6).map((meal, i) => (
          <div
            key={meal._id}
            style={{ animationDelay: `${i * 0.12}s` }}
            className="aspect-square min-w-0 flex-[0_1_150px] animate-climb rounded-full bg-white p-2 tablet:flex-[0_1_186px] shadow-[0_0_60px_10px_rgba(255,244,220,0.75)]"
          >
            <RecipeImage recipe={meal.recipeId} small className="size-full rounded-full" />
          </div>
        ))}
        {status === "ready" && meals.length === 0 && (
          <div className="size-[150px] flex-none animate-climb rounded-full bg-[#FFFDF8] p-[22px] tablet:size-[210px] tablet:p-[30px] shadow-[0_0_60px_10px_rgba(255,244,220,0.75)]">
            <div className="size-full rounded-full bg-[#F8F4EC] shadow-[inset_4px_5px_14px_rgba(90,80,70,0.2)]" />
          </div>
        )}
      </div>
      <Hills time="morning" className="h-[172px]" />
      <div className="relative p-[clamp(24px,2.6vw,36px)]">
        <h1 className="text-[clamp(42px,5vw,68px)] leading-none font-medium tracking-[-0.045em]">{weekday}</h1>
        <p aria-live="polite" className="mt-2.5 text-[19px] leading-[1.4] text-pretty">
          {date}. {status === "ready" && describeDay(meals)}
        </p>
      </div>
    </section>
  );
}

const RING = 553; // the length of a circle with a radius of 88
const GAP = 5;

/** Calories as a ring with a part for each meal, and the day's protein, carbs and fat. */
function Totals({ status, meals }: { status: Status; meals: Meal[] }) {
  const total = caloriesIn(meals);
  const calories = useCountUp(total);
  const protein = useCountUp(gramsIn(meals, "protein"));
  const carbs = useCountUp(gramsIn(meals, "carbs"));
  const fat = useCountUp(gramsIn(meals, "fat"));

  let start = 0;
  const arcs = MEALS.map(({ type, color }) => {
    const share = total ? caloriesIn(meals.filter((m) => m.mealType === type)) / total : 0;
    const length = share * RING;
    const arc = { color, length: share > 0 && share < 1 ? Math.max(0, length - GAP) : length, start };
    start += length;
    return arc;
  });

  const unknown = status === "error";
  return (
    <section
      aria-label="Totals for today"
      className="flex flex-col items-center justify-between gap-6 rounded-[36px] bg-mist p-[30px] desktop:col-span-4"
    >
      {status === "loading" ? (
        <>
          <div className="skeleton aspect-square w-[212px] max-w-full rounded-full desktop:w-[262px]" />
          <div key="loading" className="skeleton h-[78px] w-full" />
        </>
      ) : (
        <>
          <div className="relative aspect-square w-[212px] max-w-full desktop:w-[262px]">
            <svg aria-hidden viewBox="0 0 200 200" className="block w-full -rotate-90" fill="none" strokeWidth="15">
              <circle cx="100" cy="100" r="88" stroke="#DCE6F1" />
              {arcs.map((arc) => (
                <circle
                  key={arc.color}
                  cx="100"
                  cy="100"
                  r="88"
                  stroke={arc.color}
                  strokeDasharray={`${arc.length} 600`}
                  strokeDashoffset={-arc.start}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-[1.15]">
              <strong className="text-[46px] font-medium tracking-[-0.05em] tabular-nums desktop:text-[56px]">
                {unknown ? "–" : calories.toLocaleString("en-US")}
              </strong>
              <span className="text-ink-muted">calories</span>
            </div>
          </div>
          <div className="grid w-full grid-cols-3 gap-2 text-center">
            {[
              { label: "Protein", grams: protein },
              { label: "Carbs", grams: carbs },
              { label: "Fat", grams: fat },
            ].map(({ label, grams }) => (
              <div key={label} className="rounded-[22px] bg-white px-1 py-3">
                <strong className="block text-2xl leading-[1.2] font-medium tracking-[-0.035em] tabular-nums">
                  {unknown ? "–" : `${grams} g`}
                </strong>
                <span className="text-base text-ink-muted">{label}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

type MealCardProps = { meal: Meal; tint: string; leaving: boolean; onRemove: (byKeyboard: boolean) => void };

function MealCard({ meal, tint, leaving, onRemove }: MealCardProps) {
  const recipe = meal.recipeId;
  return (
    <article className="animate-pop">
      <div
        className={`flex gap-4 rounded-[26px] bg-white p-3 transition duration-300 ease-[ease] ${
          leaving ? "scale-[.94] opacity-0" : ""
        }`}
      >
        {/* The same link as View, for people who press the photo */}
        <Link
          to={`/recipes/${recipe._id}`}
          state={{ recipe, from: "/today" }}
          tabIndex={-1}
          aria-hidden
          className="size-28 flex-none overflow-hidden rounded-[20px]"
        >
          <RecipeImage recipe={recipe} small className={`size-full transition-transform duration-500 hover:scale-105 ${tint}`} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
          <div className="pt-0.5">
            <h3 className="text-lg leading-[1.2] font-semibold tracking-[-0.02em]">{recipe.title}</h3>
            <p className="mt-[3px] text-base leading-[1.35] text-ink-muted">
              {recipe.nutrition.calories} kcal, {parseMacro(recipe.nutrition.protein)} g protein
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Link
              to={`/recipes/${recipe._id}`}
              state={{ recipe, from: "/today" }}
              aria-label={`View ${recipe.title}`}
              className="btn btn-soft btn-sm"
            >
              View
            </Link>
            <button
              type="button"
              onClick={(e) => onRemove(e.detail === 0)} // 0 when pressed with the keyboard
              disabled={leaving}
              aria-label={`Remove ${recipe.title}`}
              className="btn btn-sm -mr-3 px-3 text-ink-muted hover:bg-destructive-soft hover:text-destructive"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function EmptySlot({ type }: { type: string }) {
  return (
    <Link
      to={`/library?meal=${type}`}
      className="btn justify-start gap-4 rounded-[26px] bg-white/62 p-3 font-normal hover:bg-ice"
    >
      <span
        aria-hidden
        className="size-28 flex-none rounded-full bg-white p-5 shadow-[0_10px_22px_-14px_rgba(32,52,92,0.6)]"
      >
        <span className="block size-full rounded-full bg-[#F6F7F9] shadow-[inset_0_3px_9px_rgba(40,60,90,0.16)]" />
      </span>
      <span>
        <strong className="block text-lg leading-[1.25] font-semibold tracking-[-0.02em]">Nothing here yet</strong>
        <span className="text-ink-tab underline underline-offset-[5px]">Find a {type} recipe</span>
      </span>
    </Link>
  );
}

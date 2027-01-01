import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { addMealToToday, deleteRecipe, toggleRecipeVisibility } from "../api/api";
import { ApiError, apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Notice } from "../components/Notice";
import { RecipeImage } from "../components/RecipeImage";
import { useEntry } from "../components/Reveal";
import { Switch } from "../components/Switch";
import { useTitle } from "../hooks/useTitle";
import { useToast } from "../hooks/useToast";
import { parseMacro } from "../lib/format";
import { MEALS } from "../lib/meals";
import type { MealType, Recipe } from "../lib/types";

type Status = "loading" | "missing" | "error" | "ready";
type LinkState = { recipe?: Recipe; from?: string } | null;

const COLUMNS =
  "grid grid-cols-1 gap-x-[clamp(28px,5vw,76px)] gap-y-[18px] desktop:grid-cols-2 desktop:items-start";
const PHOTO = "h-80 rounded-[36px] tablet:h-[680px]";
const SECTION_TITLE = "text-[26px] leading-[1.12] font-medium tracking-[-0.035em]";

export function RecipeDetailPage() {
  const { id = "" } = useParams();
  return <RecipeDetail key={id} id={id} />;
}

function RecipeDetail({ id }: { id: string }) {
  const { state, key } = useLocation();
  const { recipe: passed, from = "/library" } = (state as LinkState) ?? {};

  // The page we came from hands over its copy, so there is something to show while the latest one loads.
  const [recipe, setRecipe] = useState<Recipe | null>(passed?._id === id ? passed : null);
  const [status, setStatus] = useState<Status>(recipe ? "ready" : "loading");
  const { userId } = useAuth();
  const navigate = useNavigate();
  useTitle(recipe?.title ?? "Recipe");

  const load = useCallback(async () => {
    setStatus((current) => (current === "error" ? "loading" : current));
    try {
      const res = await apiRequest<{ data: Recipe }>(`/recipes/${encodeURIComponent(id)}`);
      setRecipe(res.data);
      setStatus("ready");
    } catch (err) {
      // 400 is an ID that can't exist, such as a mistyped link.
      const missing = err instanceof ApiError && (err.status === 404 || err.status === 400);
      if (missing) setStatus("missing");
      else setStatus((current) => (current === "ready" ? current : "error"));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Going back in the history also brings back the scroll position.
  const goBack = (e: MouseEvent) => {
    if (key === "default" || !state) return;
    e.preventDefault();
    navigate(-1);
  };

  if (status === "loading") return <LoadingRecipe />;

  if (status === "missing") {
    return (
      <Notice
        title="This recipe isn’t here"
        text="It may have been deleted, or made private by the person who created it."
      >
        <Link to="/library" className="btn btn-dark btn-lg">
          Browse recipes
        </Link>
      </Notice>
    );
  }

  if (status === "error" || !recipe) {
    return (
      <Notice title="The recipe didn’t load" text="Check your connection, then try again.">
        <button type="button" onClick={load} className="btn btn-dark btn-lg">
          Retry
        </button>
      </Notice>
    );
  }

  const meal = MEALS.find(({ type }) => type === recipe.mealType);
  const isMine = recipe.isAiGenerated && recipe.user === userId;
  const facts = [
    { label: "Calories", value: recipe.nutrition.calories },
    { label: "Protein", value: `${parseMacro(recipe.nutrition.protein)} g` },
    { label: "Carbs", value: `${parseMacro(recipe.nutrition.carbs)} g` },
    { label: "Fat", value: `${parseMacro(recipe.nutrition.fat)} g` },
  ];

  return (
    <div className={`pb-5 ${COLUMNS}`}>
      <div className={`relative overflow-hidden desktop:sticky desktop:top-[94px] ${PHOTO} ${meal?.tint}`}>
        <RecipeImage recipe={recipe} alt={recipe.title} className="size-full animate-pop" />
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[36px] border border-black/10" />
        <Link to={from} onClick={goBack} className="btn btn-light btn-sm absolute top-4 left-4 gap-2">
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className="stroke-icon">
            <path d="M9 3L5 7l4 4" />
          </svg>
          {from === "/today" ? "Today" : "Recipes"}
        </Link>
      </div>

      <div className="flex min-w-0 flex-col gap-7 pt-[clamp(4px,2vw,32px)]">
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-wrap gap-2 text-base font-medium">
            <span className={`rounded-[20px] px-4 py-[7px] ${meal?.tint}`}>{meal?.label}</span>
            {recipe.isAiGenerated && (
              <span className="inline-flex items-center gap-[7px] rounded-[20px] bg-mist py-[5px] pr-4 pl-[9px]">
                <img src="/bowl.svg" alt="" className="size-[26px]" />
                AI recipe
              </span>
            )}
          </div>
          <h1 className="max-w-full text-[clamp(42px,5vw,68px)] leading-none font-medium tracking-[-0.045em] text-balance wrap-break-word">
            {recipe.title}
          </h1>
        </div>

        <dl className="grid grid-cols-4 rounded-[30px] bg-mist px-2 py-5 text-center">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-base text-ink-muted">{label}</dt>
              <dd className="text-[clamp(24px,2.4vw,32px)] leading-[1.2] font-medium tracking-[-0.04em]">{value}</dd>
            </div>
          ))}
        </dl>

        <AddToToday recipe={recipe} />
        {isMine && <OwnerControls recipe={recipe} onChange={setRecipe} returnTo={from} />}

        <section>
          <h2 className={`mb-3.5 ${SECTION_TITLE}`}>Ingredients</h2>
          <ul className="grid grid-cols-1 gap-x-7 tablet:grid-cols-2">
            {recipe.ingredients.map((ingredient, i) => (
              <li key={i} className="border-t border-[#E3E9F0] py-[13px] text-pretty wrap-break-word">
                {ingredient}
              </li>
            ))}
          </ul>
        </section>

        <Method steps={recipe.steps} />
      </div>
    </div>
  );
}

/** A button that opens a choice of meals. */
function AddToToday({ recipe }: { recipe: Recipe }) {
  const [picking, setPicking] = useState(false);
  const [opened, setOpened] = useState(false); // so the button only takes the focus back after a choice
  const [adding, setAdding] = useState(false);
  const { show } = useToast();

  const add = async (type: MealType) => {
    setAdding(true);
    try {
      await addMealToToday(recipe._id, type);
      setPicking(false);
      show(`${recipe.title} added to ${type}.`, "success", { label: "See today", to: "/today" });
    } catch {
      show(`Couldn’t add it to ${type}. Try again.`, "error");
    } finally {
      setAdding(false);
    }
  };

  if (!picking) {
    return (
      <div>
        <button
          type="button"
          autoFocus={opened}
          onClick={() => {
            setPicking(true);
            setOpened(true);
          }}
          className="btn btn-dark btn-lg min-w-[190px]"
        >
          Add to today
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby="which-meal"
      className="flex max-w-[520px] animate-pop flex-col gap-3.5 rounded-[32px] bg-white px-2 pt-[18px] pb-2 shadow-[0_24px_60px_-22px_rgba(32,52,92,0.42)]"
    >
      <div className="flex items-center justify-between gap-3 pr-2.5 pl-4">
        <strong id="which-meal" className="text-lg font-semibold tracking-[-0.02em]">
          Which meal?
        </strong>
        <button
          type="button"
          onClick={() => setPicking(false)}
          className="btn btn-sm text-ink-muted hover:bg-mist-hover"
        >
          Cancel
        </button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {MEALS.map(({ type, label, tint }) => (
          <button
            key={type}
            type="button"
            autoFocus={type === recipe.mealType}
            disabled={adding}
            onClick={() => add(type)}
            className={`btn min-h-16 rounded-3xl px-1 hover:brightness-96 disabled:opacity-60 ${tint}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

type OwnerControlsProps = { recipe: Recipe; onChange: (recipe: Recipe) => void; returnTo: string };

/** Sharing and deleting, for recipes the signed-in user created. */
function OwnerControls({ recipe, onChange, returnTo }: OwnerControlsProps) {
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const { show } = useToast();
  const navigate = useNavigate();
  const isPublic = !!recipe.isPublic;

  const share = async (next: boolean) => {
    setSaving(true);
    onChange({ ...recipe, isPublic: next });
    try {
      await toggleRecipeVisibility(recipe._id, next);
      show(next ? "Now public. Anyone can find it." : "Now private. Only you can see it.");
    } catch {
      onChange(recipe);
      show("Couldn’t change who can see it. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setAsking(false);
    setSaving(true);
    try {
      await deleteRecipe(recipe._id);
      show(`${recipe.title} deleted.`);
      navigate(returnTo, { replace: true });
    } catch {
      show("Couldn’t delete that recipe. Try again.", "error");
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Your recipe"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5 rounded-[30px] bg-[#E6F2D0] py-[18px] pr-5 pl-6"
    >
      <div className="flex-[1_1_200px]">
        <strong className="block font-semibold tracking-[-0.015em]">{isPublic ? "Public" : "Private"}</strong>
        <span className="text-base text-ink-tab">
          {isPublic ? "Anyone can find it in Recipes." : "Only you can see it."}
        </span>
      </div>
      <div className="flex items-center gap-3.5">
        <Switch on={isPublic} label="Public" disabled={saving} onChange={share} />
        <button
          type="button"
          disabled={saving}
          onClick={() => setAsking(true)}
          className="btn btn-light btn-sm text-destructive"
        >
          Delete
        </button>
      </div>

      {asking && (
        <ConfirmDialog
          title={`Delete ${recipe.title}?`}
          body="This removes your recipe for good. You can’t undo it."
          action="Delete"
          onConfirm={remove}
          onCancel={() => setAsking(false)}
        />
      )}
    </section>
  );
}

/** Numbered steps on a line that turns green as the page scrolls. */
function Method({ steps }: { steps: string[] }) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();
  const scaleY = useEntry(lineRef, [0.05, 1]);
  const line = "absolute top-5 bottom-10 left-[21px] w-[3px] rounded-[2px]";

  return (
    <section>
      <h2 className={`mb-5 ${SECTION_TITLE}`}>Method</h2>
      <div className="relative">
        <span aria-hidden className={`bg-[#E6EDF5] ${line}`} />
        <motion.span
          ref={lineRef}
          aria-hidden
          className={`origin-top bg-[#7DB928] ${line}`}
          style={still ? undefined : { scaleY }}
        />
        <ol className="relative flex flex-col gap-[30px]">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-5">
              <span
                aria-hidden
                className="grid size-[45px] flex-none place-items-center rounded-full bg-[#E6F2D0] text-[19px] font-semibold"
              >
                {i + 1}
              </span>
              <p className="max-w-[520px] pt-2 text-[19px] text-pretty">{step}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LoadingRecipe() {
  return (
    <div role="status" aria-label="Loading recipe" className={COLUMNS}>
      <div className={`skeleton ${PHOTO}`} />
      <div className="flex flex-col gap-[22px] pt-9">
        <div className="skeleton h-10 w-[130px] rounded-[20px]" />
        <div className="skeleton h-[66px] w-[78%]" />
        <div className="skeleton h-[104px] rounded-[28px]" />
        <div className="skeleton h-[54px] w-[190px] rounded-[27px]" />
        <div className="skeleton h-[210px] rounded-[28px]" />
      </div>
    </div>
  );
}

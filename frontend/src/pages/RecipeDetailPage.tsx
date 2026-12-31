import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Globe, Lock, Plus, X } from "lucide-react";
import { motion } from "motion/react";
import { ApiError, apiRequest } from "../api/client";
import { addMealToToday, deleteRecipe, toggleRecipeVisibility } from "../api/api";
import type { MealType, Recipe } from "../lib/types";
import { fadeUp, mealLabel, parseMacro, recipeImageUrl } from "../lib/format";
import { ConfirmModal } from "../components/ConfirmModal";
import { Spinner } from "../components/Spinner";
import { useToast } from "../hooks/useToast";
import { useAuth } from "../auth/AuthContext";

const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner"];

type Status = "loading" | "ready" | "notfound" | "error";

interface DetailNavState {
  recipe?: Recipe;
  from?: string;
}

export function RecipeDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { show } = useToast();
  const { userId } = useAuth();

  const navState = (location.state as DetailNavState | null) ?? null;
  const seeded = navState?.recipe && navState.recipe._id === id ? navState.recipe : null;

  const [recipe, setRecipe] = useState<Recipe | null>(seeded);
  const [status, setStatus] = useState<Status>(seeded ? "ready" : "loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addedType, setAddedType] = useState<MealType | null>(null);
  const [visibilityLoading, setVisibilityLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fetch the recipe. When we arrived from Library/Today the full object is in
  // location.state (instant paint); on a hard refresh / deep link we load it.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!id) {
      setRecipe(null);
      setStatus("notfound");
      return;
    }
    if (seeded) {
      setRecipe(seeded);
      setStatus("ready");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    setError(null);
    apiRequest<{ success: boolean; data: Recipe }>(`/recipes/${encodeURIComponent(id)}`)
      .then((res) => {
        if (cancelled) return;
        setRecipe(res.data);
        setStatus("ready");
      })
      .catch((e) => {
        if (cancelled) return;
        // 400 is an ID that can't exist, such as a mistyped link.
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) {
          setStatus("notfound");
          return;
        }
        setError(e instanceof Error ? e.message : "Failed to load recipe");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [id, seeded, reloadKey]);

  const canGoBack = location.key !== "default";

  const goBack = () => {
    if (canGoBack) navigate(-1);
    else navigate("/library");
  };

  const handleAdd = async (mealType: MealType) => {
    if (!recipe || adding) return;
    setAdding(true);
    try {
      await addMealToToday(recipe._id, mealType);
      setAddedType(mealType);
      window.setTimeout(() => {
        setPicking(false);
        setAddedType(null);
      }, 1500);
    } catch (e) {
      show(e instanceof Error ? e.message : "Failed to add meal", "error");
    } finally {
      setAdding(false);
    }
  };

  const handleToggleVisibility = async () => {
    if (!recipe?.isAiGenerated || visibilityLoading) return;
    const next = !recipe.isPublic;
    setVisibilityLoading(true);
    try {
      const updated = await toggleRecipeVisibility(recipe._id, next);
      setRecipe((prev) =>
        prev
          ? { ...prev, isPublic: !!updated.isPublic, title: updated.title ?? prev.title }
          : prev,
      );
      show(updated.isPublic ? "Recipe is now public" : "Recipe is now private", "success");
    } catch (e) {
      show(e instanceof Error ? e.message : "Failed to update visibility", "error");
    } finally {
      setVisibilityLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!recipe || deleting) return;
    setDeleting(true);
    try {
      await deleteRecipe(recipe._id);
      show("Recipe deleted", "success");
      navigate(navState?.from && navState.from !== location.pathname ? navState.from : "/library", {
        replace: true,
      });
    } catch (e) {
      show(e instanceof Error ? e.message : "Failed to delete recipe", "error");
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  const renderBack = (
    <button
      onClick={goBack}
      className="inline-flex items-center gap-2 text-[13px] tracking-wide text-muted-foreground hover:text-foreground transition-colors"
      aria-label="Go back"
    >
      <ArrowLeft size={14} aria-hidden />
      Back
    </button>
  );

  if (status === "loading") {
    return (
      <motion.div {...fadeUp} className="space-y-8">
        {renderBack}
        <div className="flex items-center justify-center py-24">
          <Spinner size={32} />
        </div>
      </motion.div>
    );
  }

  if (status === "error") {
    return (
      <motion.div {...fadeUp} className="space-y-8">
        {renderBack}
        <div
          role="alert"
          className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-destructive">{error}</p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        </div>
      </motion.div>
    );
  }

  if (status === "notfound" || !recipe) {
    return (
      <motion.div {...fadeUp} className="space-y-8">
        {renderBack}
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-20 text-center">
          <h1 className="font-[var(--font-display)] text-2xl font-medium tracking-tight">
            Recipe not found
          </h1>
          <p className="mt-2 max-w-[40ch] text-sm text-muted-foreground">
            This recipe may have been deleted or is no longer visible to you.
          </p>
          <button
            onClick={() => navigate("/library")}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Back to recipes
          </button>
        </div>
      </motion.div>
    );
  }

  const stats = [
    { label: "Calories", value: String(recipe.nutrition.calories), unit: "kcal" },
    { label: "Protein", value: String(parseMacro(recipe.nutrition.protein)), unit: "g" },
    { label: "Carbs", value: String(parseMacro(recipe.nutrition.carbs)), unit: "g" },
    { label: "Fat", value: String(parseMacro(recipe.nutrition.fat)), unit: "g" },
  ];

  return (
    <motion.div {...fadeUp} className="space-y-10">
      {renderBack}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-2 lg:sticky lg:top-24">
          <div className="aspect-[4/5] overflow-hidden rounded-xl border border-border bg-secondary">
            <img
              src={recipeImageUrl(recipe.imageUrl)}
              alt={recipe.title}
              className="h-full w-full object-cover"
              decoding="async"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = recipeImageUrl(undefined);
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-3 space-y-9">
          <header className="space-y-4">
            <p className="flex items-center gap-2 text-[11px] tracking-widest uppercase text-muted-foreground">
              {mealLabel(recipe.mealType)}
              {recipe.isAiGenerated && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2 py-0.5 text-[10px] tracking-wide text-foreground border border-border">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden /> AI
                </span>
              )}
            </p>
            <h1 className="font-[var(--font-display)] text-[2rem] sm:text-[2.4rem] font-semibold leading-none tracking-tight">
              {recipe.title}
            </h1>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium tabular-nums">
                {recipe.nutrition.calories} kcal
              </span>
              <span className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-medium tabular-nums">
                {parseMacro(recipe.nutrition.protein)}g protein
              </span>
              <span className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">
                {parseMacro(recipe.nutrition.carbs)}g carbs · {parseMacro(recipe.nutrition.fat)}g fat
              </span>
            </div>
          </header>

          <div className="space-y-3">
            {!picking ? (
              <button
                onClick={() => setPicking(true)}
                disabled={adding}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={16} aria-hidden /> Add to today
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {MEAL_TYPES.map((mt) => (
                  <button
                    key={mt}
                    onClick={() => handleAdd(mt)}
                    disabled={adding}
                    className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      addedType === mt
                        ? "bg-primary border-primary text-primary-foreground"
                        : "bg-card border-border hover:border-foreground/15 hover:bg-secondary"
                    }`}
                  >
                    {adding ? (
                      <span className="size-3.5 rounded-full border-2 border-current/20 border-t-current animate-spin" aria-hidden />
                    ) : addedType === mt ? (
                      <Check size={14} aria-hidden />
                    ) : null}
                    {addedType === mt ? `Added to ${mt}` : mealLabel(mt)}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setPicking(false);
                    setAddedType(null);
                  }}
                  className="inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Cancel adding"
                >
                  <X size={14} aria-hidden />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-6 border-y border-border py-6">
            {stats.map((s, i) => (
              <div key={s.label} className={`space-y-1.5 ${i > 0 ? "sm:border-l sm:border-border sm:pl-6" : ""}`}>
                <p className="text-[10px] tracking-widest uppercase text-muted-foreground">{s.label}</p>
                <p className="font-[var(--font-display)] text-2xl font-medium tabular-nums leading-none">
                  {s.value}
                  <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">{s.unit}</span>
                </p>
              </div>
            ))}
          </div>

          <section className="space-y-4">
            <h2 className="font-[var(--font-display)] text-xl font-medium tracking-tight">Ingredients</h2>
            <ul className="border-t border-border">
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className="flex gap-5 border-b border-border py-3.5">
                  <span className="w-5 shrink-0 font-[var(--font-display)] text-sm tabular-nums text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm leading-relaxed">{ing}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="font-[var(--font-display)] text-xl font-medium tracking-tight">Instructions</h2>
            <ol className="border-t border-border">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-5 border-b border-border py-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-[var(--font-display)] text-sm font-medium tabular-nums">
                    {i + 1}
                  </span>
                  <p className="pt-0.5 text-sm leading-relaxed text-foreground/90">{step}</p>
                </li>
              ))}
            </ol>
          </section>

          {recipe.isAiGenerated && recipe.user === userId && (
            <div className="space-y-4 border-t border-border pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  {recipe.isPublic ? <Globe size={14} aria-hidden /> : <Lock size={14} aria-hidden />}
                  {recipe.isPublic ? "Public" : "Private"}
                  <span className="text-xs font-normal text-muted-foreground">AI recipe visibility</span>
                </span>
                <button
                  onClick={handleToggleVisibility}
                  disabled={visibilityLoading}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {visibilityLoading && (
                    <span className="size-3.5 rounded-full border-2 border-foreground/20 border-t-foreground animate-spin" aria-hidden />
                  )}
                  Make {recipe.isPublic ? "private" : "public"}
                </button>
              </div>
              <button
                onClick={() => setConfirmDelete(true)}
                disabled={deleting}
                className="text-sm text-destructive hover:text-destructive/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? "Deleting…" : "Delete recipe"}
              </button>
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <ConfirmModal
          title="Delete recipe?"
          description={`"${recipe.title}" will be permanently deleted.`}
          confirmLabel="Delete"
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDelete(false)}
          loading={deleting}
        />
      )}
    </motion.div>
  );
}

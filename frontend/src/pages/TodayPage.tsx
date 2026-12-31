import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { apiRequest } from "../api/client";
import type { MealPlan, Meal, Recipe } from "../lib/types";
import { todayISO, parseMacro, fadeUp } from "../lib/format";
import { MealSlot } from "../components/MealSlot";
import { Spinner } from "../components/Spinner";
import { ConfirmModal } from "../components/ConfirmModal";
import { useToast } from "../hooks/useToast";

function formatLongDate(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

export function TodayPage() {
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<{ mealId: string; title: string } | null>(null);
  const [removing, setRemoving] = useState(false);
  const navigate = useNavigate();
  const { show } = useToast();
  const today = todayISO();

  const fetchToday = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await apiRequest<{ success: boolean; data: MealPlan | null }>(
        `/meal-plans/today?date=${todayISO()}`,
      );
      setPlan(data.data ?? null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load today");
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  const confirmRemove = async () => {
    if (!plan || !pendingRemove) return;
    setRemoving(true);
    try {
      const data = await apiRequest<{ success: boolean; data: MealPlan }>(
        `/meal-plans/${plan._id}/meals/${pendingRemove.mealId}`,
        { method: "DELETE" },
      );
      setPlan(data.data);
      show("Meal removed", "success");
      setPendingRemove(null);
    } catch (e) {
      show(e instanceof Error ? e.message : "Failed to remove meal", "error");
    } finally {
      setRemoving(false);
    }
  };

  const viewRecipe = (meal: Meal) => {
    const r = meal.recipeId;
    if (!r) return;
    navigate(`/recipes/${r._id}`, {
      state: { recipe: r, from: "/today" },
    });
  };

  const { totals, byType } = useMemo(() => {
    const meals = plan?.meals ?? [];
    const byTypeFn = (type: string) => meals.filter((m) => m.mealType === type);
    const allRecipes = meals.map((m) => m.recipeId).filter(Boolean) as Recipe[];
    const t = allRecipes.reduce(
      (acc, r) => ({
        calories: acc.calories + (r.nutrition?.calories ?? 0),
        protein: acc.protein + parseMacro(r.nutrition?.protein),
        carbs: acc.carbs + parseMacro(r.nutrition?.carbs),
        fat: acc.fat + parseMacro(r.nutrition?.fat),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
    return {
      byType: byTypeFn,
      totals: t,
    };
  }, [plan]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size={32} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-destructive">{loadError}</p>
          <button
            onClick={() => {
              setLoading(true);
              fetchToday();
            }}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div {...fadeUp} className="space-y-10">
      <header className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-medium tracking-widest uppercase text-muted-foreground">
              <Calendar size={12} />
              {formatLongDate(today)}
            </p>
            <h1 className="font-[var(--font-display)] text-[2.1rem] sm:text-[2.6rem] font-semibold leading-none tracking-tight">
              What are you eating today?
            </h1>
            <p className="max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
              Your day, organized around real food. Add from your library or create something new with AI.
            </p>
          </div>
          <button
            onClick={() => navigate("/create")}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-subtle hover:bg-primary/90 transition-colors"
          >
            <Sparkles size={14} />
            Create with AI
          </button>
        </div>

        <div className="rounded-xl border border-border bg-card px-4 py-4 sm:px-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <div className="space-y-1">
              <p className="text-[10px] tracking-widest uppercase text-muted-foreground">Calories</p>
              <p className="font-[var(--font-display)] text-xl font-medium tabular-nums leading-none">
                {totals.calories.toLocaleString()}
                <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">kcal</span>
              </p>
            </div>
            <div className="hidden sm:block h-8 w-px bg-border" />
            <div className="space-y-1">
              <p className="text-[10px] tracking-widest uppercase text-muted-foreground">Protein</p>
              <p className="font-[var(--font-display)] text-xl font-medium tabular-nums leading-none">
                {totals.protein}
                <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">g</span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] tracking-widest uppercase text-muted-foreground">Carbs</p>
              <p className="font-[var(--font-display)] text-xl font-medium tabular-nums leading-none">
                {totals.carbs}
                <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">g</span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] tracking-widest uppercase text-muted-foreground">Fat</p>
              <p className="font-[var(--font-display)] text-xl font-medium tabular-nums leading-none">
                {totals.fat}
                <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">g</span>
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {(plan?.meals ?? []).length === 0 ? "No meals yet" : `${(plan?.meals ?? []).length} meals planned`}
          </p>
        </div>
      </header>

      <div className="space-y-8">
        <MealSlot
          title="Breakfast"
          meals={byType("breakfast")}
          onView={viewRecipe}
          onRemove={(mealId) => {
            const m = (plan?.meals ?? []).find((x) => x._id === mealId);
            setPendingRemove({ mealId, title: (m?.recipeId as Recipe | undefined)?.title ?? "this meal" });
          }}
          onAddClick={() => navigate("/library")}
        />
        <MealSlot
          title="Lunch"
          meals={byType("lunch")}
          onView={viewRecipe}
          onRemove={(mealId) => {
            const m = (plan?.meals ?? []).find((x) => x._id === mealId);
            setPendingRemove({ mealId, title: (m?.recipeId as Recipe | undefined)?.title ?? "this meal" });
          }}
          onAddClick={() => navigate("/library")}
        />
        <MealSlot
          title="Dinner"
          meals={byType("dinner")}
          onView={viewRecipe}
          onRemove={(mealId) => {
            const m = (plan?.meals ?? []).find((x) => x._id === mealId);
            setPendingRemove({ mealId, title: (m?.recipeId as Recipe | undefined)?.title ?? "this meal" });
          }}
          onAddClick={() => navigate("/library")}
        />
      </div>

      {pendingRemove && (
        <ConfirmModal
          title="Remove meal?"
          description={`Remove "${pendingRemove.title}" from today?`}
          confirmLabel="Remove"
          onConfirm={confirmRemove}
          onCancel={() => setPendingRemove(null)}
          loading={removing}
        />
      )}
    </motion.div>
  );
}

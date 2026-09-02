import { useEffect, useState, useMemo } from "react";
import { Search, Sparkles, SlidersHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { apiRequest } from "../api/client";
import type { Recipe, MealType } from "../lib/types";
import { fadeUp } from "../lib/format";
import { RecipeCard } from "../components/RecipeCard";
import { Spinner } from "../components/Spinner";
import { useToast } from "../hooks/useToast";

const MEAL_FILTERS: (MealType | "all")[] = ["all", "breakfast", "lunch", "dinner"];

export function LibraryPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MealType | "all">("all");
  const navigate = useNavigate();
  const { show } = useToast();

  const fetchRecipes = () => {
    setLoadError(null);
    setLoading(true);
    let cancelled = false;
    apiRequest<{ success: boolean; data: Recipe[] }>("/recipes")
      .then((data) => {
        if (!cancelled) setRecipes(data.data ?? []);
      })
      .catch((e) => {
        if (!cancelled) {
          setRecipes([]);
          setLoadError(e instanceof Error ? e.message : "Failed to load recipes");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  };

  useEffect(() => {
    const cleanup = fetchRecipes();
    return cleanup;
  }, []);

  const filtered = useMemo(() => {
    let r = recipes;
    if (filter !== "all") r = r.filter((x) => x.mealType === filter);
    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter(
        (x) =>
          x.title.toLowerCase().includes(q) ||
          x.ingredients.some((ing) => ing.toLowerCase().includes(q)),
      );
    }
    return r;
  }, [recipes, search, filter]);

  const openRecipe = (recipe: Recipe) => {
    navigate(`/recipes/${recipe._id}`, {
      state: { recipe, from: "/library" },
    });
  };

  return (
    <motion.div {...fadeUp} className="space-y-8">
      <header className="space-y-6 border-b border-border pb-8">
        <div className="space-y-2">
          <h1 className="font-[var(--font-display)] text-[2.2rem] sm:text-[2.6rem] font-semibold leading-none tracking-tight">
            Recipes
          </h1>
          <p className="max-w-[58ch] text-sm leading-relaxed text-muted-foreground">
            A curated library of real dishes. Search by name or ingredient, filter by meal, and add anything to today.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <label htmlFor="library-search" className="sr-only">
              Search recipes
            </label>
            <input
              id="library-search"
              type="text"
              placeholder="Search recipes or ingredients…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-border bg-card pl-10 pr-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
              <SlidersHorizontal size={12} /> Filter
            </span>
            {MEAL_FILTERS.map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors border ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-foreground/20"
                  }`}
                >
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {loading ? "Loading…" : `${filtered.length} ${filtered.length === 1 ? "recipe" : "recipes"}`}
          {search.trim() ? ` for “${search.trim()}”` : ""}
          {filter !== "all" ? ` · ${filter}` : ""}
        </p>
      </header>

      {loadError && (
        <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-destructive">{loadError}</p>
          <button
            onClick={() => fetchRecipes()}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size={32} />
        </div>
      ) : recipes.length === 0 && !loadError ? (
        <div className="rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <h3 className="font-[var(--font-display)] text-xl font-medium tracking-tight">No recipes yet</h3>
          <p className="mt-2 text-sm text-muted-foreground">Generate your first recipe with AI.</p>
          <button
            onClick={() => navigate("/create")}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Sparkles size={16} /> Create a recipe
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-6 py-16 text-center">
          <h3 className="font-[var(--font-display)] text-xl font-medium tracking-tight">No results for “{search}”</h3>
          <p className="mt-2 text-sm text-muted-foreground">Try a different search term or filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((recipe) => (
            <RecipeCard key={recipe._id} recipe={recipe} onClick={() => openRecipe(recipe)} />
          ))}
        </div>
      )}
    </motion.div>
  );
}

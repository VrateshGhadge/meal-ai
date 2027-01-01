import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import { Notice } from "../components/Notice";
import { RecipeCard } from "../components/RecipeCard";
import { Reveal } from "../components/Reveal";
import { Hills, Sky } from "../components/Sky";
import { useTitle } from "../hooks/useTitle";
import { MEALS } from "../lib/meals";
import type { MealType, Recipe } from "../lib/types";

const FILTERS: { label: string; type: MealType | null }[] = [{ label: "All", type: null }, ...MEALS];
const GRID = "grid grid-cols-2 gap-x-3.5 gap-y-6 desktop:grid-cols-4 desktop:gap-x-[18px] desktop:gap-y-8";
const COUNT_LINE = "mx-1 mt-[34px] mb-5 text-xl leading-normal font-medium";

// Two of the first ten cards are wide, which fills three rows of four.
const isWide = (index: number) => index === 0 || index === 5;

/** The search and filter, kept in the address so they are still there after opening a recipe and going back. */
function useSearch() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");

  // `params` lags slightly behind fast typing, so the field has its own state. The browser's
  // address is always current, so read that when the address changes, e.g. on Back.
  useEffect(() => {
    setText(new URLSearchParams(window.location.search).get("q") ?? "");
  }, [params]);

  return {
    search: text,
    filter: MEALS.find((meal) => meal.type === params.get("meal"))?.type ?? null,
    setSearch: (q: string, meal: MealType | null) => {
      setText(q);
      setParams({ ...(q && { q }), ...(meal && { meal }) }, { replace: true });
    },
  };
}

export function LibraryPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  const { search, filter, setSearch } = useSearch();
  useTitle("Recipes");

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await apiRequest<{ data: Recipe[] }>("/recipes");
      setRecipes(res.data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const query = search.trim();
  const matches = useMemo(() => {
    const wanted = query.toLowerCase();
    return recipes.filter(
      (r) =>
        (!filter || r.mealType === filter) &&
        (!wanted || [r.title, ...r.ingredients].some((text) => text.toLowerCase().includes(wanted))),
    );
  }, [recipes, query, filter]);
  const showingAll = !query && !filter;

  return (
    <>
      <SearchHeader search={search} filter={filter} onChange={setSearch} />

      {status === "loading" && (
        <>
          <p role="status" className={COUNT_LINE}>
            Loading recipes
          </p>
          <div className={GRID}>
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className={`flex flex-col gap-3 ${isWide(i) ? "col-span-2" : ""}`}>
                <div className="skeleton h-[190px] rounded-[28px] tablet:h-80" />
                <div className="skeleton h-5 w-[62%] rounded-[10px]" />
              </div>
            ))}
          </div>
        </>
      )}

      {status === "error" && (
        <Notice title="The recipe book didn’t open" text="Check your connection, then try again.">
          <button type="button" onClick={load} className="btn btn-dark btn-lg">
            Retry
          </button>
        </Notice>
      )}

      {status === "ready" && matches.length > 0 && (
        <>
          <p aria-live="polite" className={`${COUNT_LINE} tracking-[-0.015em]`}>
            {matches.length} {matches.length === 1 ? "recipe" : "recipes"}
          </p>
          <div className={GRID}>
            {matches.map((recipe, i) => (
              <Reveal
                key={`${recipe._id}-${filter}`}
                gentle
                className={`min-w-0 ${showingAll && isWide(i) ? "col-span-2" : ""}`}
              >
                <RecipeCard recipe={recipe} />
              </Reveal>
            ))}
          </div>
        </>
      )}

      {status === "ready" && matches.length === 0 && (
        <NoMatches query={query} filter={filter} onClear={() => setSearch("", null)} />
      )}
    </>
  );
}

type SearchHeaderProps = {
  search: string;
  filter: MealType | null;
  onChange: (search: string, filter: MealType | null) => void;
};

function SearchHeader({ search, filter, onChange }: SearchHeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <section className="relative overflow-hidden rounded-[36px]">
      <Sky time="day" />
      <Hills time="day" className="h-[170px]" />

      <div className="relative flex flex-col items-center gap-6 px-4 pt-[clamp(30px,3.6vw,52px)] pb-[clamp(34px,4vw,60px)] text-center">
        <h1 className="text-[clamp(42px,5vw,68px)] leading-none font-medium tracking-[-0.045em] text-balance">
          What sounds good?
        </h1>
        <div className="flex w-[min(620px,100%)] flex-col gap-2 rounded-[40px] bg-white p-2 shadow-[0_24px_60px_-24px_rgba(32,52,92,0.5)]">
          <div className="relative">
            <label htmlFor="recipe-search" className="sr-only">
              Search recipes by name or ingredient
            </label>
            <svg
              aria-hidden
              width="22"
              height="22"
              viewBox="0 0 22 22"
              className="stroke-icon pointer-events-none absolute top-[17px] left-5 stroke-[2.2] text-ink-muted"
            >
              <circle cx="9.5" cy="9.5" r="6.5" />
              <path d="M14.5 14.5L19 19" />
            </svg>
            <input
              ref={inputRef}
              id="recipe-search"
              type="search"
              value={search}
              onChange={(e) => onChange(e.target.value, filter)}
              placeholder="Dish or ingredient"
              className="h-14 w-full rounded-[32px] pr-14 pl-[54px] text-lg [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onChange("", filter);
                  inputRef.current?.focus();
                }}
                className="btn absolute top-1.5 right-1.5 size-11 rounded-full text-ink-muted hover:bg-mist"
              >
                <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" className="stroke-icon">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Filter by meal"
            className="grid grid-cols-[0.7fr_1.15fr_1fr_1fr] rounded-[32px] bg-mist p-1"
          >
            {FILTERS.map(({ label, type }) => (
              <button
                key={label}
                type="button"
                aria-pressed={filter === type}
                onClick={() => onChange(search, type)}
                className={`min-h-12 cursor-pointer rounded-[28px] px-1 text-base font-medium transition-colors duration-300 ease-[ease] ${
                  filter === type ? "bg-ink text-white" : "text-ink-tab hover:bg-mist-hover"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

type NoMatchesProps = { query: string; filter: MealType | null; onClear: () => void };

function NoMatches({ query, filter, onClear }: NoMatchesProps) {
  const createLink = (look: string) => (
    <Link to="/create" className={`btn btn-lg ${look}`}>
      Create a recipe
    </Link>
  );

  if (!query) {
    return (
      <Notice
        title={filter ? `No ${filter} recipes yet` : "No recipes yet"}
        text="Describe a dish and let MealAI write the recipe."
      >
        {createLink("btn-dark")}
      </Notice>
    );
  }
  return (
    <Notice
      title={`Nothing matches “${query}”${filter ? ` in ${filter}` : ""}`}
      text="Try another word, or describe it and let MealAI write the recipe."
    >
      <button type="button" onClick={onClear} className="btn btn-dark btn-lg">
        Show all recipes
      </button>
      {createLink("btn-soft")}
    </Notice>
  );
}

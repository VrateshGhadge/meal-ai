import { Plus, X } from "lucide-react";
import type { Meal } from "../lib/types";
import { recipeImageUrl, parseMacro } from "../lib/format";

export function MealSlot({
  title,
  meals,
  onView,
  onRemove,
  onAddClick,
}: {
  title: string;
  meals: Meal[];
  onView: (meal: Meal) => void;
  onRemove: (mealId: string) => void;
  onAddClick: () => void;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
        <h2 className="font-[var(--font-display)] text-[1.35rem] font-medium leading-none tracking-tight">
          {title}
        </h2>
        <span className="text-[11px] tracking-widest uppercase text-muted-foreground">
          {meals.length === 0 ? "Nothing planned" : `${meals.length} ${meals.length === 1 ? "item" : "items"}`}
        </span>
      </div>

      {meals.length === 0 ? (
        <button
          onClick={onAddClick}
          className="group flex w-full items-center justify-between gap-4 rounded-xl border border-dashed border-border bg-card px-4 py-5 text-left transition-colors hover:border-foreground/20 hover:bg-secondary/40"
        >
          <span className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-secondary border border-border text-muted-foreground group-hover:text-foreground transition-colors">
              <Plus size={15} />
            </span>
            <span className="space-y-0.5">
              <span className="block text-sm font-medium text-foreground">Add {title.toLowerCase()}</span>
              <span className="block text-xs text-muted-foreground">Choose from recipes or create with AI</span>
            </span>
          </span>
          <span className="hidden sm:inline text-xs font-medium text-muted-foreground group-hover:text-foreground">
            Browse →
          </span>
        </button>
      ) : (
        <div className="space-y-3">
          {meals.map((meal) => {
            const r = meal.recipeId;
            if (!r) return null;
            return (
              <div
                key={meal._id}
                className="group flex flex-col sm:flex-row gap-4 rounded-xl border border-border bg-card p-3 sm:p-4 transition-shadow hover:shadow-card"
              >
                <button
                  onClick={() => onView(meal)}
                  className="relative w-full sm:w-[220px] h-44 sm:h-[132px] shrink-0 overflow-hidden rounded-lg bg-secondary text-left"
                  aria-label={`View ${r.title}`}
                >
                  <img
                    src={recipeImageUrl(r.imageUrl)}
                    alt={r.title}
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] will-change-transform"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = recipeImageUrl(undefined);
                    }}
                  />
                </button>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 py-0.5">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        onClick={() => onView(meal)}
                        className="text-left font-[var(--font-display)] text-[1.15rem] font-medium leading-tight tracking-tight hover:text-primary transition-colors"
                      >
                        {r.title}
                      </button>
                      <button
                        onClick={() => onRemove(meal._id)}
                        className="inline-flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-transparent text-muted-foreground hover:border-border hover:bg-secondary hover:text-foreground transition-colors"
                        aria-label={`Remove ${r.title} from ${title}`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-foreground">
                        {r.nutrition.calories} kcal
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-foreground">
                        {parseMacro(r.nutrition.protein)}g protein
                      </span>
                      <span className="text-muted-foreground">{r.mealType}</span>
                    </div>
                  </div>
                  <div>
                    <button
                      onClick={() => onView(meal)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground hover:text-foreground transition-colors"
                    >
                      View recipe <span aria-hidden>→</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

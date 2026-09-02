import type { Recipe } from "../lib/types";
import { recipeImageUrl, mealLabel, parseMacro } from "../lib/format";

export function RecipeCard({ recipe, onClick }: { recipe: Recipe; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group text-left w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="overflow-hidden rounded-xl bg-secondary border border-border">
        <div className="aspect-[4/3] overflow-hidden bg-secondary">
          <img
            src={recipeImageUrl(recipe.imageUrl)}
            alt={recipe.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] will-change-transform"
            loading="lazy"
            decoding="async"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = recipeImageUrl(undefined);
            }}
          />
        </div>
      </div>
      <div className="pt-4 space-y-2">
        <div className="flex items-center gap-2 text-[11px] tracking-widest uppercase text-muted-foreground">
          <span>{mealLabel(recipe.mealType)}</span>
          {recipe.isAiGenerated && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              AI
            </span>
          )}
        </div>
        <h3 className="font-[var(--font-display)] text-[1.25rem] font-medium leading-tight tracking-tight line-clamp-2 group-hover:text-primary transition-colors">
          {recipe.title}
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-secondary px-2.5 py-1 text-foreground tabular-nums">{recipe.nutrition.calories} kcal</span>
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-foreground tabular-nums">
            {parseMacro(recipe.nutrition.protein)}g protein
          </span>
        </div>
      </div>
    </button>
  );
}

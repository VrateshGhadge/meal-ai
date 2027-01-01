import { Link, useLocation } from "react-router-dom";
import { parseMacro } from "../lib/format";
import { MEALS } from "../lib/meals";
import type { Recipe } from "../lib/types";
import { RecipeImage } from "./RecipeImage";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const { pathname, search } = useLocation();
  const tint = MEALS.find((meal) => meal.type === recipe.mealType)?.tint;

  return (
    <Link
      to={`/recipes/${recipe._id}`}
      state={{ recipe, from: pathname + search }}
      className="group flex animate-pop flex-col gap-3"
    >
      <span className={`relative block h-[190px] overflow-hidden rounded-[28px] after:absolute after:inset-0 after:rounded-[28px] after:border after:border-black/10 tablet:h-80 ${tint}`}>
        <RecipeImage
          recipe={recipe}
          lazy
          className="size-full transition-transform duration-[800ms] ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105"
        />
        {recipe.isAiGenerated && (
          <span className="absolute top-3 left-3 z-1 inline-flex items-center gap-[5px] rounded-[18px] bg-white py-1 pr-[11px] pl-1.5 text-[15px] leading-[1.4] font-semibold">
            <img src="/bowl.svg" alt="" className="size-[22px]" />
            AI
          </span>
        )}
      </span>
      <span className="flex flex-col gap-0.5 px-1">
        <strong className="text-[19px] leading-[1.2] font-semibold tracking-[-0.02em] text-pretty wrap-break-word underline-offset-4 group-hover:underline">{recipe.title}</strong>
        <span className="text-base text-ink-muted">
          {recipe.nutrition.calories} kcal, {parseMacro(recipe.nutrition.protein)} g protein
        </span>
      </span>
    </Link>
  );
}

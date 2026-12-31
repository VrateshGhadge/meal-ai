import { useState } from "react";
import type { Recipe } from "../lib/types";
import { FALLBACK_IMAGE } from "../lib/format";

type Props = { recipe: Recipe; alt?: string; className?: string };

/** A recipe's photo, or a stand-in if it has none or it won't load. */
export function RecipeImage({ recipe, alt = "", className }: Props) {
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const url = recipe.imageUrl;
  return (
    <img
      src={url && url !== brokenUrl ? url : FALLBACK_IMAGE}
      alt={alt}
      onError={() => setBrokenUrl(url)}
      className={`object-cover ${className ?? ""}`}
    />
  );
}

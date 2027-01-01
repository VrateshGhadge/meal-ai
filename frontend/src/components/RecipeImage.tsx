import { useState } from "react";
import type { Recipe } from "../lib/types";
import { FALLBACK_IMAGE } from "../lib/format";

type Props = {
  recipe: Recipe;
  alt?: string;
  className?: string;
  lazy?: boolean;
  /** Shown at 200px or less, so a small copy will do. */
  small?: boolean;
};

/** Unsplash can send its photos smaller, and in the lightest format the browser knows. */
function lighter(url: string, small?: boolean): string {
  if (!url.startsWith("https://images.unsplash.com/")) return url;
  const photo = new URL(url);
  photo.searchParams.set("auto", "format");
  if (small) photo.searchParams.set("w", "400");
  return photo.href;
}

/** A recipe's photo, or a stand-in if it has none or it won't load. */
export function RecipeImage({ recipe, alt = "", className, lazy, small }: Props) {
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const url = recipe.imageUrl;
  return (
    <img
      src={lighter(url && url !== brokenUrl ? url : FALLBACK_IMAGE, small)}
      alt={alt}
      loading={lazy ? "lazy" : undefined}
      onError={() => setBrokenUrl(url)}
      className={`object-cover ${className ?? ""}`}
    />
  );
}

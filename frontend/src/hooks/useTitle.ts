import { useEffect } from "react";

/** Names the browser tab after the page, like "Today | MealAI". */
export function useTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} | MealAI` : "MealAI";
  }, [page]);
}

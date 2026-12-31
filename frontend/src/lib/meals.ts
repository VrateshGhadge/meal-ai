import type { MealType } from "./types";

/** The three meals, in order, each with its own pair of colours. */
export const MEALS: { type: MealType; label: string; tint: string; dot: string; color: string }[] = [
  {
    type: "breakfast",
    label: "Breakfast",
    tint: "bg-breakfast",
    dot: "bg-breakfast-dot",
    color: "var(--color-breakfast-dot)",
  },
  { type: "lunch", label: "Lunch", tint: "bg-lunch", dot: "bg-lunch-dot", color: "var(--color-lunch-dot)" },
  { type: "dinner", label: "Dinner", tint: "bg-dinner", dot: "bg-dinner-dot", color: "var(--color-dinner-dot)" },
];

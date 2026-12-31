export function parseMacro(value: string | number | undefined): number {
  if (typeof value === "number") return value;
  const m = String(value ?? "").match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

// Today in the user's own time zone, as YYYY-MM-DD. (toISOString would give the
// UTC day, which in India is still yesterday until 5:30 AM.)
export function todayISO(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function mealLabel(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

// Where the Create page keeps an unfinished prompt.
export const PROMPT_DRAFT_KEY = "promptDraft";

export const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80";

export function recipeImageUrl(url?: string): string {
  return url || FALLBACK_IMAGE;
}

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const },
};

export const scaleIn = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
};

export function mealTypeTime(mealType: string): string {
  if (mealType === "breakfast") return "10 min";
  if (mealType === "lunch") return "15 min";
  return "25 min";
}

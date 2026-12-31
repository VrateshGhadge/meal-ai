import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { apiRequest } from "../api/client";
import type { MealPlan } from "../lib/types";
import { PROMPT_DRAFT_KEY, fadeUp, todayISO } from "../lib/format";
import { useToast } from "../hooks/useToast";

const MAX_PROMPT = 500; // the backend refuses longer prompts

const CHIPS = [
  { label: "Dinner", append: "dinner" },
  { label: "High Protein", append: "high protein" },
  { label: "Low Calorie", append: "under 450 calories" },
  { label: "Vegetarian", append: "vegetarian" },
  { label: "Quick", append: "ready in 20 minutes" },
];

export function CreatePage() {
  const [prompt, setPrompt] = useState(() => sessionStorage.getItem(PROMPT_DRAFT_KEY) ?? "");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { show } = useToast();

  // Keep the text if the user leaves the page or has to sign in again.
  useEffect(() => sessionStorage.setItem(PROMPT_DRAFT_KEY, prompt), [prompt]);

  const appendToPrompt = (text: string) =>
    setPrompt((p) => {
      const next = p ? `${p} ${text}` : text;
      return next.length <= MAX_PROMPT ? next : p;
    });

  const handleGenerate = async () => {
    if (!prompt.trim() || generating) return;
    setGenerating(true);
    setError("");
    try {
      await apiRequest<{ success: boolean; data: MealPlan }>("/ai/generate-recipe", {
        method: "POST",
        body: { prompt: prompt.trim(), date: todayISO() },
      });
      sessionStorage.removeItem(PROMPT_DRAFT_KEY);
      show("Recipe created and added to today!", "success");
      navigate("/today");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to generate recipe";
      setError(msg);
      show(msg, "error");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <motion.div {...fadeUp} className="max-w-[720px] mx-auto w-full">
      <div className="text-center space-y-3 mb-8">
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles size={12} />
          AI cooking assistant
        </p>
        <h1 className="font-[var(--font-display)] text-[2rem] sm:text-[2.4rem] font-semibold leading-none tracking-tight">
          What would you like to cook?
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground max-w-[52ch] mx-auto">
          Describe what you have, what you are craving, or any preferences. The assistant will compose a complete recipe and
          add it to today.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="p-5 sm:p-6">
          <label htmlFor="prompt" className="sr-only">
            Describe what you want to cook
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="I have chicken, rice, broccoli and eggs…"
            maxLength={MAX_PROMPT}
            aria-invalid={!!error}
            aria-describedby={error ? "create-error create-hint" : "create-hint"}
            className="min-h-[132px] w-full resize-none bg-transparent text-[15px] leading-relaxed placeholder:text-muted-foreground/60 focus:outline-none"
            disabled={generating}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  disabled={generating}
                  onClick={() => appendToPrompt(chip.append)}
                  className="rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/15 hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <span id="create-hint" className="text-xs tabular-nums text-muted-foreground shrink-0">{prompt.length}/{MAX_PROMPT}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-border bg-secondary/20 px-5 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground">
            Example: “I have salmon and quinoa, high protein, under 500 calories”
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating || !prompt.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {generating ? (
              <>
                <span className="size-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                Creating…
              </>
            ) : (
              <>
                Generate recipe <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div id="create-error" role="alert" aria-live="assertive" className="mt-4 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {!generating && !error && (
        <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
          Your personal cooking assistant. No magic — just good food, composed around what you have.
        </p>
      )}
    </motion.div>
  );
}

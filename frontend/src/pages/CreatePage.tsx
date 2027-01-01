import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, apiRequest } from "../api/client";
import { BowlBuddy, useWatchPointer, type Mood } from "../components/BowlBuddy";
import { Navbar } from "../components/Navbar";
import { Hills, Sky, type TimeOfDay } from "../components/Sky";
import { useTitle } from "../hooks/useTitle";
import { useToast } from "../hooks/useToast";
import { PROMPT_DRAFT_KEY, todayISO } from "../lib/format";
import type { MealPlan } from "../lib/types";

type Phase = "write" | "failed" | "cooking" | "limit";

const MAX_PROMPT = 500; // the backend refuses longer prompts

const QUICK_PICKS = [
  { label: "Dinner", words: "dinner" },
  { label: "High protein", words: "high protein" },
  { label: "Low calorie", words: "under 450 calories" },
  { label: "Vegetarian", words: "vegetarian" },
  { label: "Quick", words: "ready in 20 minutes" },
];

const SCENES: Record<Phase, { time: TimeOfDay; mood: Mood }> = {
  write: { time: "morning", mood: "happy" },
  failed: { time: "morning", mood: "sad" },
  cooking: { time: "day", mood: "cooking" },
  limit: { time: "evening", mood: "asleep" },
};
const TIMES: TimeOfDay[] = ["morning", "day", "evening"];

/** The number of recipes a day, if that is why the request was refused. */
function dailyLimitFrom(err: unknown): string | undefined {
  if (!(err instanceof ApiError) || err.status !== 429) return undefined;
  return err.message.match(/limit of (\d+)/)?.[1];
}

export function CreatePage() {
  const [text, setText] = useState(() => sessionStorage.getItem(PROMPT_DRAFT_KEY) ?? "");
  const [picks, setPicks] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>("write");
  const [limit, setLimit] = useState("10");
  const pageRef = useWatchPointer<HTMLDivElement>();
  const isOpen = useRef(true);
  const navigate = useNavigate();
  const { show } = useToast();
  useTitle("Create");

  // Keep the text if the user leaves the page or has to sign in again.
  useEffect(() => sessionStorage.setItem(PROMPT_DRAFT_KEY, text), [text]);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const words = text.trim();
  const pickedWords = QUICK_PICKS.filter(({ label }) => picks.includes(label)).map((pick) => pick.words);
  const writing = phase === "write" || phase === "failed";
  const { time, mood } = SCENES[phase];

  const generate = async () => {
    setPhase("cooking");
    try {
      const prompt = [words, ...pickedWords].filter(Boolean).join(", ");
      const res = await apiRequest<{ data: MealPlan }>("/ai/generate-recipe", {
        method: "POST",
        body: { prompt, date: todayISO() },
      });
      sessionStorage.removeItem(PROMPT_DRAFT_KEY);
      const { recipeId, mealType } = res.data.meals[res.data.meals.length - 1]; // the new one is last
      const message = `${recipeId.title} is ready. It’s on today’s ${mealType}.`;
      if (isOpen.current) {
        show(message);
        navigate("/today");
      } else {
        // The user went somewhere else in the meantime, so don't pull them away.
        show(message, "success", { label: "See today", to: "/today" });
      }
    } catch (err) {
      const reached = dailyLimitFrom(err);
      if (reached) setLimit(reached);
      setPhase(reached ? "limit" : "failed");
      if (!isOpen.current) {
        show(
          reached ? `That’s all ${reached} recipes for today.` : "Your recipe didn’t come through. Try again.",
          "error",
        );
      }
    }
  };

  const togglePick = (label: string) =>
    setPicks((current) => (current.includes(label) ? current.filter((p) => p !== label) : [...current, label]));

  const title = {
    write: "What are you in the mood for?",
    failed: "What are you in the mood for?",
    cooking: "Writing your recipe",
    limit: `That’s all ${limit} for today`,
  }[phase];

  return (
    <div ref={pageRef} className="relative flex min-h-screen flex-col overflow-clip pt-3">
      {TIMES.map((t) => (
        <Sky key={t} time={t} shown={t === time} />
      ))}
      {TIMES.map((t) => (
        <Hills key={t} time={t} shown={t === time} className="h-[380px]" />
      ))}
      <Navbar />

      <main
        id="main"
        tabIndex={-1}
        className="relative flex flex-1 flex-col items-center justify-center px-3 pt-[26px] pb-[70px] text-center outline-none"
      >
        <div
          className={`transition-[width] duration-[800ms] ease-[cubic-bezier(.3,.9,.3,1)] ${
            writing ? "w-32" : "w-[220px]"
          }`}
        >
          <BowlBuddy mood={mood} />
        </div>
        <h1
          className={`mt-3.5 text-[clamp(42px,5vw,68px)] leading-none font-medium tracking-[-0.045em] text-balance transition-colors duration-[900ms] ease-[ease] ${
            phase === "limit" ? "text-white" : ""
          }`}
        >
          {title}
        </h1>

        {writing && (
          <PromptCard
            text={text}
            onTextChange={setText}
            picks={picks}
            onTogglePick={togglePick}
            room={MAX_PROMPT - pickedWords.reduce((sum, w) => sum + w.length + 2, 0)}
            failed={phase === "failed"}
            canGenerate={!!words || picks.length > 0}
            onGenerate={generate}
          />
        )}

        {phase === "cooking" && (
          <div role="status" className="mt-[18px] flex max-w-[560px] animate-pop flex-col items-center gap-[22px]">
            <p className="max-w-full text-xl leading-normal text-balance wrap-break-word">
              {words ? `“${words}”` : picks.join(", ")}
            </p>
            <p className="rounded-[26px] bg-white/80 px-[22px] py-3">When it’s ready, it goes straight onto Today.</p>
          </div>
        )}

        {phase === "limit" && (
          <div role="status" className="mt-[18px] flex animate-pop flex-col items-center gap-7 text-white">
            <p className="max-w-[440px] text-xl leading-normal text-balance">
              You can create {limit} a day. Come back tomorrow for more, or cook something from the recipe book
              tonight.
            </p>
            <Link to="/library" className="btn btn-light btn-lg text-ink">
              Browse recipes
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}

type PromptCardProps = {
  text: string;
  onTextChange: (text: string) => void;
  picks: string[];
  onTogglePick: (label: string) => void;
  /** How long the text may be. Quick picks are sent with it, so they use up some of the 500 characters. */
  room: number;
  failed: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
};

function PromptCard(props: PromptCardProps) {
  const { text, onTextChange, picks, onTogglePick, room, failed, canGenerate, onGenerate } = props;
  const nearlyFull = text.length >= room - 20;

  return (
    <div className="mt-7 w-[min(680px,100%)] animate-pop rounded-[38px] bg-white p-2.5 text-left shadow-[0_34px_80px_-32px_rgba(32,52,92,0.55)]">
      <label htmlFor="prompt" className="sr-only">
        Describe the recipe you want
      </label>
      <textarea
        id="prompt"
        rows={4}
        maxLength={room}
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        aria-describedby="prompt-length"
        placeholder="Chickpeas and lots of herbs, something crisp"
        className="block min-h-[138px] w-full resize-none rounded-[28px] px-[18px] pt-[18px] pb-1.5 text-xl leading-[1.45]"
      />
      <p
        id="prompt-length"
        className={`px-[18px] pb-3 text-right text-base tabular-nums ${
          nearlyFull ? "text-destructive" : "text-ink-muted"
        }`}
      >
        {text.length} / {nearlyFull ? room : MAX_PROMPT}
      </p>
      {failed && (
        <p role="alert" className="mx-2 mb-3.5 animate-pop rounded-[22px] bg-breakfast px-[18px] py-[13px] text-[#7E271D]">
          The recipe didn’t come through. Everything you chose is still here, so try again.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-[18px] px-2 pb-2">
        <div role="group" aria-label="Quick picks" className="flex flex-[1_1_300px] flex-wrap gap-1.5">
          {QUICK_PICKS.map(({ label, words }) => {
            const on = picks.includes(label);
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                disabled={!on && text.length + words.length + 2 > room}
                onClick={() => onTogglePick(label)}
                className={`btn btn-sm border-2 px-3.5 ${
                  on ? "border-leaf bg-[#C6E58A]" : "border-transparent bg-mist hover:bg-mist-hover disabled:opacity-55"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          disabled={!canGenerate}
          onClick={onGenerate}
          className="btn btn-dark btn-lg max-w-full flex-[1_0_auto] disabled:opacity-55"
        >
          {failed ? "Try again" : "Generate recipe"}
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError, wakeServer } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { BowlBuddy, useWatchPointer, type Mood } from "../components/BowlBuddy";
import { Hills, Sky } from "../components/Sky";
import { useTitle } from "../hooks/useTitle";
import { useToast } from "../hooks/useToast";

type Field = "username" | "email" | "password";
type FieldErrors = Partial<Record<Field, string>>;

const EMAIL_MESSAGE = "Enter your email address.";
const SHORT_USERNAME = "Use at least 3 characters.";
const SHORT_PASSWORD = "Use at least 6 characters.";

function findErrors(values: Record<Field, string>, creating: boolean): FieldErrors {
  const errors: FieldErrors = {};
  if (creating) {
    const username = values.username.trim();
    if (!username) errors.username = "Pick a username.";
    else if (username.length < 3) errors.username = SHORT_USERNAME;
  }
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) errors.email = EMAIL_MESSAGE;
  if (!values.password) errors.password = creating ? "Choose a password." : "Enter your password.";
  else if (creating && values.password.length < 6) errors.password = SHORT_PASSWORD;
  return errors;
}

/** Matches a refused request to the field that caused it, if there is one. */
function fieldErrorsFrom(err: unknown): FieldErrors {
  if (!(err instanceof ApiError)) return {};
  if (err.status === 401) return { password: "Email or password is incorrect. Try again." };
  if (err.status === 409) {
    return /username/i.test(err.message)
      ? { username: "That username is taken. Try another." }
      : { email: "This email already has an account. Sign in instead." };
  }
  if (err.status === 400) {
    if (/email/i.test(err.message)) return { email: EMAIL_MESSAGE };
    if (/username/i.test(err.message)) return { username: SHORT_USERNAME };
    if (/password/i.test(err.message)) return { password: SHORT_PASSWORD };
  }
  return {};
}

export function AuthPage() {
  const [creating, setCreating] = useState(false);
  const [values, setValues] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [focused, setFocused] = useState<Field | null>(null);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const { login, register } = useAuth();
  const { show } = useToast();
  const pageRef = useWatchPointer<HTMLDivElement>();
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  useTitle(creating ? "Create account" : "Sign in");

  const hasErrors = Object.values(errors).some(Boolean);
  const mood: Mood = busy ? "cooking" : hasErrors ? "sad" : focused === "password" ? "shy" : "happy";

  // After a refused submit, go to the first field that needs fixing. Typing in a field
  // clears its error, which must not move the focus on to the next one.
  const [attempts, setAttempts] = useState(0);
  useEffect(() => {
    if (!attempts) return;
    const wrong = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (wrong ?? submitRef.current)?.focus();
  }, [attempts]);

  // Say why it's taking long, instead of leaving people to wonder if it's stuck.
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  const switchTo = (next: boolean) => {
    setCreating(next);
    setErrors({});
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found = findErrors(values, creating);
    setErrors(found);
    if (Object.keys(found).length) {
      setAttempts((n) => n + 1);
      return;
    }

    setBusy(true);
    setFocused(null); // the fields are locked now, and a locked field doesn't report losing the focus
    try {
      const email = values.email.trim();
      if (creating) await register(values.username.trim(), email, values.password);
      else await login(email, values.password);
      // GuestGuard sends signed-in users on to Today.
    } catch (err) {
      const refused = fieldErrorsFrom(err);
      setErrors(refused);
      setAttempts((n) => n + 1);
      if (!Object.keys(refused).length) {
        show(err instanceof Error ? err.message : "Something went wrong. Please try again.", "error");
      }
      setBusy(false);
    }
  };

  const field = (name: Field) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (value: string) => {
      setValues((v) => ({ ...v, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
    onFocus: () => {
      setFocused(name);
      wakeServer(); // in case the page was left open long enough for the server to go back to sleep
    },
    onBlur: () => setFocused(null),
  });

  return (
    <div ref={pageRef} className="relative flex min-h-screen flex-col overflow-hidden">
      <Sky time="morning" shown={!creating} />
      <Sky time="day" shown={creating} />
      <Hills time="morning" shown={!creating} className="h-[360px]" />
      <Hills time="day" shown={creating} className="h-[360px]" />

      <header className="relative mx-auto w-full max-w-[1296px] px-6 pt-[22px]">
        <Link to="/" aria-label="MealAI home" className="inline-flex">
          <img src="/logo.svg" alt="" className="h-10 w-[161px]" />
        </Link>
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-center px-4 pt-5 pb-[72px]">
        <div className="-mb-[26px] w-[168px] animate-climb">
          <BowlBuddy mood={mood} />
        </div>

        <div className="relative w-[min(440px,100%)] rounded-[40px] bg-white px-3 pt-3 pb-[26px] shadow-[0_40px_90px_-34px_rgba(32,52,92,0.55)]">
          <div
            role="group"
            aria-label="Sign in or create an account"
            className="relative grid grid-cols-2 rounded-[30px] bg-mist p-1"
          >
            <span
              aria-hidden
              className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-[26px] bg-ink transition-transform duration-[450ms] ease-[cubic-bezier(.3,.9,.3,1)] ${
                creating ? "translate-x-full" : ""
              }`}
            />
            {[false, true].map((option) => (
              <button
                key={String(option)}
                type="button"
                aria-pressed={creating === option}
                disabled={busy}
                onClick={() => switchTo(option)}
                className={`relative min-h-[50px] cursor-pointer rounded-[26px] px-1.5 py-px font-medium transition-colors duration-300 ease-[ease] disabled:cursor-default ${
                  creating === option ? "text-white" : "text-ink-tab enabled:hover:text-ink disabled:opacity-60"
                }`}
              >
                {option ? "Create account" : "Sign in"}
              </button>
            ))}
          </div>

          <form ref={formRef} noValidate onSubmit={submit} className="px-[18px] pt-[26px]">
            <fieldset disabled={busy} className="flex min-w-0 flex-col gap-[18px]">
              <h1 className="text-[34px] leading-[1.05] font-medium tracking-[-0.04em]">
                {creating ? "Set up your account" : "Welcome back"}
              </h1>
              {creating && (
                <div className="animate-pop">
                  <TextField
                    label="Username"
                    type="text"
                    autoComplete="username"
                    hint="At least 3 characters"
                    {...field("username")}
                  />
                </div>
              )}
              <TextField label="Email" type="email" autoComplete="email" {...field("email")} />
              <TextField
                label="Password"
                type="password"
                autoComplete={creating ? "new-password" : "current-password"}
                hint={creating ? "At least 6 characters" : undefined}
                {...field("password")}
              />
              <button
                ref={submitRef}
                type="submit"
                className="btn btn-dark btn-lg mt-1 w-full disabled:opacity-70"
              >
                {busy ? (creating ? "Creating account…" : "Signing in…") : creating ? "Create account" : "Sign in"}
              </button>
            </fieldset>
            <p role="status" className="text-center text-base leading-[1.35] text-balance text-ink-muted">
              {slow && (
                <span className="block animate-pop pt-3.5">
                  Still working. If our server was asleep, this can take up to a minute.
                </span>
              )}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

type TextFieldProps = {
  label: string;
  name: string;
  type: string;
  autoComplete: string;
  /** What the field accepts, shown until there is an error to show instead. */
  hint?: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
};

function TextField({ label, name, type, hint, error, onChange, ...input }: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const note = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={name} className="text-base font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={isPassword && visible ? "text" : type}
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={note}
          className={`h-[54px] w-full rounded-[20px] border-2 bg-mist pl-[18px] transition-[background-color,border-color,opacity] focus:bg-mist-hover disabled:opacity-60 ${
            isPassword ? "pr-[76px]" : "pr-[18px]"
          } ${error ? "border-[#B3372B]" : "border-transparent"}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onMouseDown={(e) => e.preventDefault()} // keeps the cursor in the field
            onClick={() => setVisible((v) => !v)}
            className="btn absolute top-[5px] right-[5px] h-11 rounded-[16px] px-3.5 text-base text-ink-tab enabled:hover:bg-white/70 disabled:opacity-60"
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${name}-hint`} className="text-base leading-[1.35] text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} role="alert" className="animate-pop text-base leading-[1.35] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

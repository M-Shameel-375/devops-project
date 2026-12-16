"use client";

import { ArrowLeft, ArrowRight, AtSign, Camera, Check, CheckCircle2, Loader2, MapPin, Plus, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Avatar, ErrorNote } from "@/components/app-ui/primitives";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { appFetch } from "@/lib/app-api";
import { initialsFor } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { profileCompleteness } from "@/shared/account/completeness";
import { normalizeUsername, USERNAME_CHANGE_DAYS, USERNAME_MAX } from "@/shared/account/username";
import { useAppUser } from "@/shared/auth/app-user-context";
import { PhotoPicker } from "@/shared/uploads/photo-picker";

const EASE = [0.22, 1, 0.36, 1] as const;
const STEPS = [
  { title: "Make it yours", text: "Your name and the handle people find you by." },
  { title: "Put a face to it", text: "A photo and a headline build trust fast." },
  { title: "Say a little more", text: "A few lines on what you're working towards." },
] as const;
const BIO_MAX = 500;

type Check = { state: "idle" | "checking" | "ok" | "bad"; message: string };

function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-sm font-semibold" htmlFor={id}>{label}</Label>
      {children}
      {hint && <small className="text-xs text-(--text-subtle)">{hint}</small>}
    </div>
  );
}

/** Live score of how complete the profile is, beside the steps. */
function ScoreRing({ percent }: { percent: number }) {
  const reduced = useReducedMotion();
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  return (
    <span className="relative grid size-20 shrink-0 place-items-center">
      <svg aria-hidden className="size-20 -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" fill="none" r={radius} stroke="var(--surface-3)" strokeWidth="7" />
        <motion.circle
          animate={{ strokeDashoffset: circumference * (1 - percent / 100) }}
          cx="40"
          cy="40"
          fill="none"
          initial={false}
          r={radius}
          stroke="var(--primary-solid)"
          strokeDasharray={circumference}
          strokeLinecap="round"
          strokeWidth="7"
          transition={{ duration: reduced ? 0 : 0.6, ease: EASE }}
        />
      </svg>
      <span className="absolute font-heading text-lg font-semibold tabular-nums">{percent}%</span>
    </span>
  );
}

export function WelcomeView() {
  const user = useAppUser();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [values, setValues] = useState({ name: user.name, username: user.username, headline: user.headline, location: user.location, bio: user.bio });
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [check, setCheck] = useState<Check>({ state: "ok", message: "" });
  const [nextChangeAt, setNextChangeAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const score = profileCompleteness({ ...values, avatarUrl });
  const firstName = values.name.trim().split(/\s+/)[0] || "there";
  const usernameChanged = values.username !== user.username;

  // Checks the username a moment after typing stops.
  useEffect(() => {
    if (!usernameChanged) return;
    const name = values.username;
    const timer = window.setTimeout(async () => {
      try {
        const result = await appFetch<{ available: boolean; problem: string | null; nextChangeAt: string | null }>(`/api/me/username?name=${encodeURIComponent(name)}`);
        setNextChangeAt(result.nextChangeAt);
        setCheck(result.available ? { state: "ok", message: "Available" } : { state: "bad", message: result.problem ?? "That username can't be used." });
      } catch {
        setCheck({ state: "idle", message: "" });
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [values.username, usernameChanged]);

  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => {
    const value = key === "username" ? normalizeUsername(event.target.value).replace(/[^a-z0-9_]/g, "") : event.target.value;
    if (key === "username") setCheck(value === user.username ? { state: "ok", message: "" } : { state: "checking", message: "Checking" });
    setValues((current) => ({ ...current, [key]: value }));
  };

  const canContinue = step === 0 ? values.name.trim().length >= 2 && check.state !== "bad" && check.state !== "checking" && !(usernameChanged && nextChangeAt) : true;

  async function finishSetup() {
    await appFetch("/api/me/onboarding", { method: "POST" });
  }

  async function skip() {
    try {
      await finishSetup();
      toast("You can finish your profile any time from your account menu.");
      router.replace("/dashboard");
      router.refresh();
    } catch (skipError) {
      toast.error(skipError instanceof Error ? skipError.message : "Please try again.");
    }
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      await appFetch("/api/me/profile", { method: "PATCH", body: values });
      await finishSetup();
      setDone(true);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your profile couldn't be saved.");
      if (saveError instanceof Error && /username/i.test(saveError.message)) setStep(0);
    } finally {
      setSaving(false);
    }
  }

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1);
    else void save();
  }

  return (
    <div className="min-h-svh bg-(--bg) text-(--text)">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-8 sm:py-5">
        <Brand />
        {!done && (
          <Button onClick={() => void skip()} size="sm" type="button" variant="ghost">
            Skip for now <X size={15} />
          </Button>
        )}
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 pb-10 sm:px-8 sm:pb-16 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-12">
        {/* Progress, and how the profile looks right now. Phones get a slim strip above the form instead. */}
        <aside className="hidden content-start gap-5 lg:grid">
          <div className="flex items-center gap-4 rounded-xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-sm)">
            <ScoreRing percent={score.percent} />
            <div className="min-w-0">
              <p className="font-heading text-base font-semibold">Profile strength</p>
              <p className="mt-0.5 text-[13px] text-(--text-muted)">{score.percent >= 80 ? "Looking great." : "Complete profiles get more swap requests."}</p>
            </div>
          </div>

          <ol className="hidden gap-1 lg:grid">
            {STEPS.map((item, index) => {
              const state = done || index < step ? "done" : index === step ? "now" : "later";
              return (
                <li key={item.title}>
                  <button
                    className={cn("flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors duration-200", state === "now" ? "bg-(--surface)" : "hover:bg-(--surface)/60", done && "pointer-events-none")}
                    disabled={done || index > step}
                    onClick={() => setStep(index)}
                    type="button"
                  >
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors duration-300", state === "done" ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : state === "now" ? "border-(--primary-solid) text-(--primary-text)" : "border-(--line-strong) text-(--text-subtle)")}>
                      {state === "done" ? <Check size={14} strokeWidth={3} /> : index + 1}
                    </span>
                    <span className="grid min-w-0">
                      <strong className={cn("text-sm font-semibold", state === "later" && "text-(--text-muted)")}>{item.title}</strong>
                      <small className="text-[13px] text-(--text-muted)">{item.text}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)">
            <p className="border-b border-(--line) px-4 py-2 text-xs font-semibold tracking-wide text-(--text-subtle) uppercase">Preview</p>
            <div className="flex items-center gap-3 p-4">
              <Avatar initials={initialsFor(values.name || user.name)} size="md" url={avatarUrl} />
              <div className="grid min-w-0">
                <strong className="truncate text-sm font-semibold">{values.name || "Your name"}</strong>
                <small className="truncate text-[13px] text-(--text-muted)">{values.headline || "Your headline"}</small>
                <small className="flex items-center gap-2 truncate text-xs text-(--text-subtle)">
                  @{values.username || "username"}
                  {values.location && <span className="inline-flex items-center gap-0.5"><MapPin size={11} /> {values.location}</span>}
                </small>
              </div>
            </div>
          </div>
        </aside>

        <section className="min-w-0">
          {!done && (
            <div className="mb-4 lg:hidden">
              <div aria-hidden className="flex gap-1.5">
                {STEPS.map((item, index) => (
                  <span className={cn("h-1 flex-1 rounded-full transition-colors duration-500", index <= step ? "bg-(--primary-solid)" : "bg-(--surface-3)")} key={item.title} />
                ))}
              </div>
              <p className="mt-2 flex justify-between text-xs font-semibold text-(--text-muted)">
                <span>Step {step + 1} of {STEPS.length}</span>
                <span>Profile strength <span className="text-(--text) tabular-nums">{score.percent}%</span></span>
              </p>
            </div>
          )}
          <AnimatePresence initial={false} mode="wait">
            {done ? (
              <motion.div animate={{ opacity: 1, y: 0 }} className="grid max-w-xl justify-items-start gap-5 rounded-xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-md) sm:p-9" initial={{ opacity: 0, y: 12 }} key="done" transition={{ duration: 0.4, ease: EASE }}>
                <span className="grid size-12 place-items-center rounded-xl bg-(--success-soft) text-(--success)"><CheckCircle2 size={24} /></span>
                <div>
                  <h1 className="font-heading text-[clamp(1.6rem,3vw,2.1rem)] leading-tight font-semibold tracking-[-0.02em]">You&apos;re all set, {firstName}.</h1>
                  <p className="mt-2 text-base text-(--text-muted)">Next, list a skill you can teach and one you want to learn. That&apos;s what matching runs on.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild><Link href="/skills/new"><Plus size={16} /> Add your first skill</Link></Button>
                  <Button asChild variant="outline"><Link href="/dashboard">Go to dashboard</Link></Button>
                </div>
              </motion.div>
            ) : (
              <motion.div animate={{ opacity: 1, x: 0 }} className="max-w-xl" exit={{ opacity: 0, x: -16 }} initial={{ opacity: 0, x: 16 }} key={step} transition={{ duration: 0.3, ease: EASE }}>
                <p className="hidden text-[13px] font-semibold text-(--primary-text) lg:block">Step {step + 1} of {STEPS.length}</p>
                <h1 className="font-heading text-[1.45rem] sm:text-[clamp(1.6rem,3vw,2.1rem)] lg:mt-1 leading-tight font-semibold tracking-[-0.02em]">
                  {step === 0 ? `Welcome to Skill-Verse, ${firstName}` : STEPS[step].title}
                </h1>
                <p className="mt-1.5 text-sm text-(--text-muted) sm:mt-2 sm:text-base">{step === 0 ? "Let's set up your profile. It takes about a minute, and you can skip it." : STEPS[step].text}</p>

                <div className="mt-5 grid gap-5 rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm) sm:mt-7 sm:p-6">
                  {error && <ErrorNote message={error} />}

                  {step === 0 && (
                    <>
                      <Field id="welcome-name" label="Your name">
                        <Input autoFocus id="welcome-name" maxLength={60} onChange={set("name")} value={values.name} />
                      </Field>
                      <Field
                        hint={nextChangeAt && usernameChanged ? `You changed it recently. Next change: ${new Date(nextChangeAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.` : `Lowercase letters, numbers and underscores. You can change it once every ${USERNAME_CHANGE_DAYS} days.`}
                        id="welcome-username"
                        label="Username"
                      >
                        <span className="relative">
                          <AtSign className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
                          <Input aria-describedby="welcome-username-state" className="pr-28 pl-9" id="welcome-username" maxLength={USERNAME_MAX} onChange={set("username")} value={values.username} />
                          <span className={cn("absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1 text-xs font-semibold", check.state === "ok" ? "text-(--success)" : check.state === "bad" ? "text-(--danger)" : "text-(--text-subtle)")} id="welcome-username-state">
                            {check.state === "checking" && <Loader2 className="animate-spin" size={13} />}
                            {check.state === "ok" && usernameChanged && <Check size={13} />}
                            {usernameChanged ? check.message : ""}
                          </span>
                        </span>
                        <small className="text-xs text-(--text-muted)">Your profile link: skill-verse.tech/people/{values.username || "username"}</small>
                      </Field>
                    </>
                  )}

                  {step === 1 && (
                    <>
                      <div className="flex items-center gap-4">
                        <Avatar initials={initialsFor(values.name || user.name)} size="lg" url={avatarUrl} />
                        <div className="grid gap-1.5">
                          <Button onClick={() => setPhotoOpen(true)} size="sm" type="button" variant="outline"><Camera size={15} /> {avatarUrl ? "Change photo" : "Add a photo"}</Button>
                          <small className="text-xs text-(--text-subtle)">PNG or JPG, up to 4 MB.</small>
                        </div>
                      </div>
                      {photoOpen && (
                        <div className="rounded-xl border border-(--line) p-4">
                          <PhotoPicker
                            avatarUrl={avatarUrl}
                            initials={initialsFor(values.name || user.name)}
                            onCancel={() => setPhotoOpen(false)}
                            onSave={async (url) => {
                              await appFetch("/api/me/profile", { method: "PUT", body: { avatarUrl: url } });
                              setAvatarUrl(url);
                              setPhotoOpen(false);
                            }}
                          />
                        </div>
                      )}
                      <Field hint="One line people see under your name." id="welcome-headline" label="Headline">
                        <Input autoFocus id="welcome-headline" maxLength={100} onChange={set("headline")} placeholder="For example: CS graduate learning backend development" value={values.headline} />
                      </Field>
                      <Field id="welcome-location" label="City">
                        <Input id="welcome-location" maxLength={80} onChange={set("location")} placeholder="For example: Islamabad" value={values.location} />
                      </Field>
                    </>
                  )}

                  {step === 2 && (
                    <Field hint={`${values.bio.length}/${BIO_MAX}`} id="welcome-bio" label="About you">
                      <textarea
                        autoFocus
                        className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
                        id="welcome-bio"
                        maxLength={BIO_MAX}
                        onChange={set("bio")}
                        placeholder="What you're good at, what you want to learn next, and how you like to learn."
                        rows={5}
                        value={values.bio}
                      />
                    </Field>
                  )}

                  {/* On phones the buttons stay pinned to the bottom of the screen, within thumb reach. */}
                  <div className="flex items-center justify-between gap-3 border-t border-(--line) pt-4 max-sm:sticky max-sm:bottom-0 max-sm:-mx-4 max-sm:-mb-4 max-sm:rounded-b-2xl max-sm:bg-(--surface) max-sm:px-4 max-sm:pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pt-5">
                    {step > 0 ? (
                      <Button onClick={() => setStep(step - 1)} type="button" variant="ghost"><ArrowLeft size={16} /> Back</Button>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs text-(--text-subtle)"><Sparkles size={13} /> About a minute</span>
                    )}
                    <Button disabled={!canContinue || saving} onClick={next} type="button">
                      {saving && <Loader2 className="animate-spin" size={16} />}
                      {step < STEPS.length - 1 ? "Continue" : "Finish"} {!saving && <ArrowRight size={16} />}
                    </Button>
                  </div>
                </div>

                <div aria-hidden className="mt-5 hidden gap-1.5 lg:flex">
                  {STEPS.map((item, index) => (
                    <span className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", index <= step ? "bg-(--primary-solid)" : "bg-(--surface-3)")} key={item.title} />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}

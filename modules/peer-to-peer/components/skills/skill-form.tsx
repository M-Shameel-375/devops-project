"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { appFetch } from "@/lib/app-api";
import { MAX_DESCRIPTION_LENGTH, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, SKILL_LEVELS, type PostLanguage, type SkillAvailability, type SkillCatalog, type SkillDetails, type SkillListing, type SkillType } from "@/modules/peer-to-peer/lib/skills";
import { ChoiceChips, ExchangePicker, PickedSkill, SkillPicker } from "./skill-pickers";
import { Preview, Step } from "./skill-form-parts";

interface FormProps {
  listing?: SkillListing;
  initialSkillId?: string;
  initialWantId?: string;
  catalog: SkillCatalog | null;
  mine: SkillListing[];
}

export function SkillForm({ listing, initialSkillId, initialWantId, catalog, mine }: FormProps) {
  const router = useRouter();
  const editing = Boolean(listing);
  // Every new post is one swap: a skill you teach, and what you want to learn back.
  // Older "request" posts keep their shape when edited.
  const type: SkillType = listing?.type ?? "teach";
  const [picked, setPicked] = useState<PickedSkill | null>(() => {
    const skill = catalog?.skills.find((item) => item.id === initialSkillId);
    return skill ? { id: skill.id, name: skill.name, category: skill.category } : null;
  });
  const [categoryId, setCategoryId] = useState("");
  const [details, setDetails] = useState<SkillDetails>({
    level: listing?.level ?? "intermediate",
    years: listing?.years ?? null,
    description: listing?.description ?? "",
    availability: listing?.availability ?? [],
    format: listing?.format ?? "either",
    visibility: listing?.visibility ?? "public",
    exchangeSkillIds: listing?.exchangeSkillIds ?? (initialWantId && catalog?.skills.some((skill) => skill.id === initialWantId) ? [initialWantId] : []),
    openToAny: listing?.openToAny ?? false,
    languages: listing?.languages ?? ["english"],
    sessionMinutes: listing?.sessionMinutes ?? 60,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = <K extends keyof SkillDetails>(key: K, value: SkillDetails[K]) => setDetails((current) => ({ ...current, [key]: value }));
  const toggleIn = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  const teaching = type === "teach";
  const mainSkillId = listing?.skillId ?? picked?.id;
  const skillMissing = !editing && (!picked || (!picked.id && !categoryId));
  // Quick picks: skills you already want (or teach) in your other posts.
  const suggestions = [...new Set(mine.flatMap((item) => (teaching ? (item.type === "learn" ? [item.skillId] : item.exchangeSkillIds) : item.type === "teach" ? [item.skillId] : [])))];
  const exchangeNames = details.exchangeSkillIds.map((id) => catalog?.skills.find((skill) => skill.id === id)?.name ?? listing?.exchange.find((item) => item.skillId === id)?.name ?? "Skill");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (skillMissing) {
      setError(picked ? "Choose a category for your new skill." : "Choose the skill you can teach first.");
      return;
    }
    if (teaching && !details.exchangeSkillIds.length && !details.openToAny) {
      setError("Pick at least one skill you want to learn in return, or turn on Open to learning anything.");
      return;
    }

    setSaving(true);
    setError("");
    const body = { ...details, openToAny: teaching && details.openToAny };

    try {
      if (listing) {
        await appFetch(`/api/me/skills/${listing.id}`, { method: "PATCH", body });
        toast.success(`${listing.skillName} was updated.`);
        router.push(`/skills/${listing.id}`);
      } else {
        const { id } = await appFetch<{ id: string }>("/api/me/skills", {
          method: "POST",
          body: { ...body, type, ...(picked?.id ? { skillId: picked.id } : { customName: picked?.name, categoryId }) },
        });
        toast.success(`Your swap post for ${picked?.name} is live.`);
        router.push(`/skills/${id}`);
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your post couldn't be saved. Please try again.");
      setSaving(false);
    }
  }

  let step = 0;
  const next = () => ++step;

  return (
    <form className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" onSubmit={handleSubmit}>
      <div className="grid min-w-0 gap-4">
        {!editing && (
          <>
            <Step hint="Pick one from the list, or add your own. Make another post for each extra skill." number={next()} title="Which skill can you teach?">
              {catalog ? <SkillPicker catalog={catalog} categoryId={categoryId} onCategory={setCategoryId} onPick={setPicked} picked={picked} /> : <RowsSkeleton label="Loading skills" rows={2} />}
            </Step>
          </>
        )}

        <Step number={next()} title={teaching ? "How experienced are you?" : "What's your current level?"}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Level" onChange={(value) => update("level", value as SkillDetails["level"])} options={SKILL_LEVELS} value={details.level} />
            {teaching && (
              <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
                Years of experience
                <Input className="h-10 font-normal" inputMode="numeric" max={50} min={0} onChange={(event) => update("years", event.target.value === "" ? null : Math.min(50, Math.max(0, Math.trunc(Number(event.target.value)))))} placeholder="Optional" type="number" value={details.years ?? ""} />
              </label>
            )}
          </div>
        </Step>

        <Step
          hint={teaching ? "Required. Matching looks for people who teach these and want what you teach. Up to 8." : "Matching looks for people who want these. You can choose up to 8."}
          number={next()}
          title={teaching ? "What would you like to learn in return?" : "What can you teach in return?"}
        >
          {catalog ? (
            <div className="grid gap-3">
              <ExchangePicker catalog={catalog} exclude={mainSkillId} onChange={(ids) => update("exchangeSkillIds", ids)} selected={details.exchangeSkillIds} suggestions={suggestions} />
              {teaching && (
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-(--surface-2) px-3 py-2.5">
                  <span className="grid">
                    <strong className="text-sm font-semibold">Open to learning anything</strong>
                    <small className="text-[13px] text-(--text-muted)">You&apos;ll also match people who teach skills not on your list.</small>
                  </span>
                  <Switch checked={details.openToAny} onCheckedChange={(checked) => update("openToAny", checked)} />
                </label>
              )}
            </div>
          ) : (
            <RowsSkeleton label="Loading skills" rows={2} />
          )}
        </Step>

        <Step number={next()} title={teaching ? "What will you cover?" : "What's your goal?"}>
          <textarea
            aria-label={teaching ? "Description" : "Learning goal"}
            className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(event) => update("description", event.target.value)}
            placeholder={teaching ? "For example: basics, functions and a small project we build together." : "For example: I want to build my first REST API."}
            rows={4}
            value={details.description}
          />
          <p className="mt-1 text-right text-xs text-(--text-subtle) tabular-nums">{details.description.length}/{MAX_DESCRIPTION_LENGTH}</p>
        </Step>

        <Step number={next()} title="How do you want to meet?">
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <p className="text-[13px] font-semibold text-(--text-muted)">When you&apos;re free</p>
              <ChoiceChips label="Availability" onToggle={(value: SkillAvailability) => update("availability", toggleIn(details.availability, value))} options={SKILL_AVAILABILITY} selected={details.availability} />
            </div>
            <div className="grid gap-1.5">
              <p className="text-[13px] font-semibold text-(--text-muted)">Format</p>
              <ChoiceChips label="Session format" onToggle={(value) => update("format", value)} options={SESSION_FORMATS} selected={[details.format]} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Session length" onChange={(value) => update("sessionMinutes", Number(value))} options={SESSION_LENGTHS} value={String(details.sessionMinutes)} />
              <div className="grid gap-1.5">
                <p className="text-[13px] font-semibold text-(--text-muted)">Languages</p>
                <ChoiceChips
                  label="Languages"
                  onToggle={(value: PostLanguage) => {
                    const nextLanguages = toggleIn(details.languages, value);
                    if (nextLanguages.length) update("languages", nextLanguages);
                  }}
                  options={POST_LANGUAGES}
                  selected={details.languages}
                />
              </div>
            </div>
          </div>
        </Step>

        <Step
          footer={
            <footer className="flex items-center justify-between gap-2 border-t border-(--line) px-5 py-4 sm:px-6">
              <Button asChild variant="ghost">
                <Link href={listing ? `/skills/${listing.id}` : "/skills"}>Cancel</Link>
              </Button>
              <Button disabled={saving} size="lg" type="submit">
                {saving && <Spinner />}
                {editing ? "Save changes" : "Publish swap post"}
              </Button>
            </footer>
          }
          title="Visibility"
        >
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="grid">
              <strong className="text-base font-semibold">Post it now</strong>
              <small className="text-[13px] text-(--text-muted)">Turn this off to save it as paused. Paused posts aren&apos;t matched.</small>
            </span>
            <Switch checked={details.visibility === "public"} onCheckedChange={(checked) => update("visibility", checked ? "public" : "hidden")} />
          </label>
          {error && <div className="mt-3"><ErrorNote message={error} /></div>}
        </Step>
      </div>

      <Preview category={listing?.category ?? picked?.category} details={details} exchangeNames={exchangeNames} skillName={listing?.skillName ?? picked?.name ?? ""} type={type} />
    </form>
  );
}

"use client";

import { ArrowLeft, CalendarClock, Check, Eye, EyeOff, GraduationCap, Inbox, Lightbulb, Pencil, Sparkles, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, ErrorNote, formatDate, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, listingStrength, SESSION_FORMATS, SKILL_AVAILABILITY, SKILL_LEVELS, type SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { Card, CardHeader, StatCard } from "@/shared/ui/page-parts";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] font-medium text-(--text-subtle)">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

export function SkillDetailView({ id }: { id: string }) {
  const router = useRouter();
  const load = useCallback(() => appFetch<SkillListing>(`/api/me/skills/${id}`), [id]);
  const { data: item, setData, error, loading } = useApiData(load, `/api/me/skills/${id}`);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  async function toggleVisibility(listing: SkillListing) {
    const next = listing.visibility === "public" ? "hidden" : "public";

    setData({ ...listing, visibility: next });
    try {
      await appFetch(`/api/me/skills/${listing.id}`, { method: "PATCH", body: { visibility: next } });
    } catch (toggleError) {
      setData(listing);
      toast.error(toggleError instanceof Error ? toggleError.message : "That didn't work. Please try again.");
    }
  }

  function askDelete(listing: SkillListing) {
    setConfirm({
      title: `Remove ${listing.skillName}?`,
      description: "It moves to Archived in My skills, so its history is kept. You can restore it at any time.",
      confirmLabel: "Remove skill",
      danger: true,
      onConfirm: async () => {
        try {
          await appFetch(`/api/me/skills/${listing.id}`, { method: "DELETE" });
          toast.success(`${listing.skillName} was removed.`);
          router.push("/skills");
        } catch (deleteError) {
          toast.error(deleteError instanceof Error ? deleteError.message : "That didn't work. Please try again.");
        }
      },
    });
  }

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href="/skills">
        <ArrowLeft size={15} /> My skills
      </Link>

      {error && <ErrorNote message={error} />}
      {loading && !item && (
        <Card>
          <RowsSkeleton label="Loading skill" rows={6} />
        </Card>
      )}

      {item && (() => {
        const teaching = item.type === "teach";
        const { score, tips } = listingStrength(item.type, item);

        return (
          <>
            {item.moderation.status === "removed" && (
              <p className="mb-4 rounded-lg border border-(--danger-line) bg-(--danger-soft) px-4 py-3 text-sm text-(--danger)" role="alert">
                An admin took this skill down, so others can&apos;t see it.{item.moderation.reason ? ` Reason: ${item.moderation.reason}` : ""}
              </p>
            )}
            <Card className="mb-4 flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                  {teaching ? <Sparkles size={22} /> : <GraduationCap size={22} />}
                </span>
                <div className="min-w-0">
                  <h1 className="font-heading text-xl font-semibold tracking-[-0.01em] wrap-anywhere">{item.skillName}</h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Teaching" : "Learning"}</Badge>
                    <Badge>{item.category}</Badge>
                    {item.moderation.status === "removed" ? (
                      <Badge tone="danger">Taken down by an admin</Badge>
                    ) : item.visibility === "public" ? (
                      <Badge tone="success"><Eye size={12} /> Active</Badge>
                    ) : (
                      <Badge><EyeOff size={12} /> Paused</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="mr-2 flex cursor-pointer items-center gap-2 text-[13px] font-medium text-(--text-muted)">
                  <Switch aria-label="Show this skill to others" checked={item.visibility === "public" && item.moderation.status === "active"} disabled={item.moderation.status === "removed"} onCheckedChange={() => void toggleVisibility(item)} />
                  Active
                </label>
                <Button asChild variant="outline">
                  <Link href={`/skills/${item.id}/edit`}><Pencil size={15} /> Edit</Link>
                </Button>
                <Button onClick={() => askDelete(item)} type="button" variant="outline">
                  <Trash2 size={15} /> Remove
                </Button>
              </div>
            </Card>

            <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard icon={Users} label={teaching ? "Want to learn this" : "Can teach this"} note="Other people on Skill-Verse" value={item.stats.demand} />
              <StatCard icon={Inbox} label="Swap requests" note="Sent or received" value={item.stats.requests} />
              <StatCard icon={CalendarClock} label="Sessions" note="Using this skill" value={item.stats.sessions} />
              <StatCard icon={Eye} label="Views" note="Counted once matching opens" value={item.stats.views} />
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <Card>
                <CardHeader title="Listing details" />
                <dl className="grid grid-cols-2 gap-4 p-5">
                  <Fact label="Level">{labelFor(SKILL_LEVELS, item.level)}</Fact>
                  {teaching && <Fact label="Experience">{item.years === null ? "Not added" : `${item.years} ${item.years === 1 ? "year" : "years"}`}</Fact>}
                  <Fact label={teaching ? "Wants in return" : "Can teach in return"}>{item.exchange.length ? item.exchange.map((skill) => skill.name).join(", ") : item.openToAny ? "Anything" : "Not set"}{item.exchange.length > 0 && item.openToAny ? ", or anything" : ""}</Fact>
                  <Fact label="Session length">{item.sessionMinutes} minutes</Fact>
                  <Fact label="Meets by">{labelFor(SESSION_FORMATS, item.format)}</Fact>
                  <Fact label="Free on">{item.availability.length ? item.availability.map((slot) => labelFor(SKILL_AVAILABILITY, slot)).join(", ") : "Not added"}</Fact>
                  <Fact label="Added">{formatDate(item.createdAt)}</Fact>
                  <Fact label="Last updated">{formatDate(item.updatedAt)}</Fact>
                </dl>
                <div className="border-t border-(--line) p-5">
                  <h3 className="text-[13px] font-medium text-(--text-subtle)">{teaching ? "What you can teach" : "Your goal"}</h3>
                  <p className="mt-1 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{item.description || "Nothing written yet."}</p>
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-heading text-base font-semibold">Listing strength</h2>
                  <span className="font-heading text-xl font-semibold tabular-nums">{score}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
                  <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-700 ease-smooth" style={{ width: `${score}%` }} />
                </div>
                {tips.length > 0 ? (
                  <>
                    <ul className="mt-4 grid gap-2.5">
                      {tips.map((tip) => (
                        <li className="flex items-start gap-2 text-sm text-(--text-muted)" key={tip}>
                          <Lightbulb className="mt-0.5 shrink-0 text-(--text-subtle)" size={15} /> {tip}
                        </li>
                      ))}
                    </ul>
                    <Button asChild className="mt-4 w-full" variant="outline">
                      <Link href={`/skills/${item.id}/edit`}>Improve this listing</Link>
                    </Button>
                  </>
                ) : (
                  <p className="mt-4 flex items-center gap-2 text-sm text-(--text-muted)">
                    <Check className="text-(--primary-text)" size={15} strokeWidth={3} /> This listing is ready for matching.
                  </p>
                )}
              </Card>
            </div>
          </>
        );
      })()}

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}

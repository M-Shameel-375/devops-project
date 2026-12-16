"use client";

import { ArrowLeftRight, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { appFetch } from "@/lib/app-api";
import type { SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { MAX_INTRO_LENGTH, type PersonProfile } from "@/modules/peer-to-peer/lib/swaps";

export interface RequestTarget {
  personId: string;
  personName: string;
  /** Skill IDs to pick first, for example from the match that was clicked. */
  teachSkillId?: string;
  learnSkillId?: string;
}

function RequestForm({ target, onClose, onSent }: { target: RequestTarget; onClose: () => void; onSent: () => void }) {
  const [mine, setMine] = useState<{ skillId: string; skillName: string }[] | null>(null);
  const [profile, setProfile] = useState<PersonProfile | null>(null);
  const [loadError, setLoadError] = useState("");
  const [teach, setTeach] = useState("");
  const [learn, setLearn] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([appFetch<SkillListing[]>("/api/me/skills"), appFetch<PersonProfile>(`/api/people/${target.personId}`)])
      .then(([listings, person]) => {
        if (!active) return;

        const live = listings.filter((item) => item.visibility === "public" && item.moderation.status === "active");
        const options = new Map<string, string>();
        live.filter((item) => item.type === "teach").forEach((item) => options.set(item.skillId, item.skillName));
        live.filter((item) => item.type === "learn").forEach((item) => item.exchange.forEach((skill) => !options.has(skill.skillId) && options.set(skill.skillId, skill.name)));
        const myTeach = [...options].map(([skillId, skillName]) => ({ skillId, skillName }));

        setMine(myTeach);
        setProfile(person);
        setTeach(myTeach.find((item) => item.skillId === target.teachSkillId)?.skillId ?? myTeach[0]?.skillId ?? "");
        setLearn(person.teaches.find((item) => item.skillId === target.learnSkillId)?.skillId ?? person.teaches[0]?.skillId ?? "");
      })
      .catch((fetchError: unknown) => active && setLoadError(fetchError instanceof Error ? fetchError.message : "Unable to load the details."));

    return () => {
      active = false;
    };
  }, [target]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!teach || !learn) return;

    setSending(true);
    setError("");

    try {
      await appFetch("/api/swaps", { method: "POST", body: { receiverId: target.personId, teachSkillId: teach, learnSkillId: learn, message } });
      toast.success(`Request sent to ${target.personName}.`);
      onSent();
      onClose();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Your request couldn't be sent.");
      setSending(false);
    }
  }

  if (loadError) return <ErrorNote message={loadError} />;
  if (!mine || !profile) return <RowsSkeleton label="Loading" rows={3} />;

  const first = target.personName.split(" ")[0];

  if (profile.blocked) return <p className="text-sm text-(--text-muted)">You can&apos;t send a request to this person.</p>;
  // Waiting on a request either way: answer or wait for that first.
  if (profile.pairStatus === "sent" || profile.pairStatus === "received") {
    return <p className="text-sm text-(--text-muted)">You already have a request waiting with {first}. Check your swap requests.</p>;
  }

  if (mine.length === 0) {
    return (
      <div className="grid gap-3 text-sm text-(--text-muted)">
        <p>A swap is two-way, so you need a live offer, or a request that says what you can teach back.</p>
        <Button asChild className="w-fit">
          <Link href="/skills/new"><Plus size={15} /> Create a swap post</Link>
        </Button>
      </div>
    );
  }

  if (profile.teaches.length === 0) {
    return <p className="text-sm text-(--text-muted)">{first} hasn&apos;t listed anything to teach yet, so there&apos;s nothing to swap for. Check back later.</p>;
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      {profile.pairStatus === "active" && <p className="rounded-lg bg-(--primary-soft) px-3 py-2 text-[13px] text-(--on-primary-soft)">You&apos;re already swapping with {first}. This adds another skill swap with its own goals and sessions, in the same chat.</p>}
      {error && <ErrorNote message={error} />}

      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <Select label="You'll teach" onChange={setTeach} options={mine.map((item) => ({ value: item.skillId, label: item.skillName }))} value={teach} />
        <ArrowLeftRight className="mb-3 hidden text-(--text-subtle) sm:block" size={16} />
        <Select label={`${first} will teach you`} onChange={setLearn} options={profile.teaches.map((item) => ({ value: item.skillId, label: item.name }))} value={learn} />
      </div>

      <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
        Introduce yourself (optional)
        <textarea
          className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal text-(--text) transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
          maxLength={MAX_INTRO_LENGTH}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={`Say hello, and what you'd like to cover with ${first}.`}
          rows={3}
          value={message}
        />
        <span className="text-right font-normal text-(--text-subtle) tabular-nums">{message.length}/{MAX_INTRO_LENGTH}</span>
      </label>

      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={sending || !teach || !learn} type="submit">
          {sending && <Spinner />}
          Send request
        </Button>
      </div>
    </form>
  );
}

/** Sends a swap request: what you'll teach, what you'll learn, and a short hello. */
export function RequestModal({ target, onClose, onSent }: { target: RequestTarget | null; onClose: () => void; onSent: () => void }) {
  return (
    <Modal description="The chat opens once they accept." onClose={onClose} open={Boolean(target)} title={target ? `Swap with ${target.personName}` : "Send a swap request"}>
      {target && <RequestForm key={target.personId} onClose={onClose} onSent={onSent} target={target} />}
    </Modal>
  );
}

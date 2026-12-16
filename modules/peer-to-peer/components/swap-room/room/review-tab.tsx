"use client";

import { Lock, Star } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SwapRoomApi } from "../use-swap-room";
import { RoomInfo, first } from "./room-shared";

function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return <span className="flex gap-0.5 text-(--warning)">{Array.from({ length: 5 }, (_, index) => <Star className={index < value ? "fill-current" : "opacity-30"} key={index} size={size} />)}</span>;
}

export function ReviewTab({ info, api }: { info: RoomInfo; api: SwapRoomApi }) {
  const room = api.room;
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(room?.myReview?.stars ?? 0);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState(room?.myReview?.body ?? "");
  const [saving, setSaving] = useState(false);
  const partner = first(info.partnerName);
  const card = "rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm)";

  if (!room) return null;

  if (room.completedSessions === 0) {
    return <p className={cn(card, "flex items-start gap-2 text-[13px] text-(--text-muted)")}><Lock className="mt-0.5 shrink-0" size={14} /> You can review {partner} after your first completed session.</p>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stars) return;
    setSaving(true);
    if (await api.saveReview(stars, text.trim())) setEditing(false);
    setSaving(false);
  }

  return (
    <div className="grid gap-3">
      {room.myReview && !editing ? (
        <div className={cn(card, "grid animate-in justify-items-center gap-2 py-6 text-center duration-200 fade-in")}>
          <Stars size={20} value={room.myReview.stars} />
          <strong className="text-sm font-semibold">Your review of {partner}</strong>
          {room.myReview.body && <p className="text-[13px] wrap-anywhere text-(--text-muted)">&ldquo;{room.myReview.body}&rdquo;</p>}
          <Button onClick={() => { setStars(room.myReview!.stars); setText(room.myReview!.body ?? ""); setEditing(true); }} size="sm" type="button" variant="outline">Edit review</Button>
        </div>
      ) : (
        <form className={cn(card, "grid gap-4")} onSubmit={(event) => void submit(event)}>
          <div>
            <h3 className="text-sm font-semibold">How was learning with {partner}?</h3>
            <p className="mt-0.5 text-xs text-(--text-muted)">{room.completedSessions} {room.completedSessions === 1 ? "session" : "sessions"} completed. Your rating shows on their profile.</p>
          </div>
          <div aria-label="Rating" className="flex gap-1" onMouseLeave={() => setHovered(0)} role="radiogroup">
            {[1, 2, 3, 4, 5].map((value) => (
              <button aria-checked={stars === value} aria-label={`${value} ${value === 1 ? "star" : "stars"}`} className="rounded p-0.5 text-(--warning) transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--primary-solid)" key={value} onClick={() => setStars(value)} onMouseEnter={() => setHovered(value)} role="radio" type="button">
                <Star className={value <= (hovered || stars) ? "fill-current" : "opacity-40"} size={26} />
              </button>
            ))}
          </div>
          <textarea aria-label="Written review" className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={500} onChange={(event) => setText(event.target.value)} placeholder="What went well? What could be better? (optional)" rows={3} value={text} />
          <div className="flex justify-end gap-2">
            {editing && <Button onClick={() => setEditing(false)} type="button" variant="outline">Cancel</Button>}
            <Button disabled={!stars || saving} type="submit">{saving ? "Saving" : room.myReview ? "Save review" : "Submit review"}</Button>
          </div>
        </form>
      )}

      <div className={card}>
        <h3 className="mb-2 text-sm font-semibold">{partner}&apos;s review of you</h3>
        {room.theirReview ? (
          <div className="grid gap-1.5"><Stars value={room.theirReview.stars} />{room.theirReview.body && <p className="text-[13px] wrap-anywhere text-(--text-muted)">&ldquo;{room.theirReview.body}&rdquo;</p>}</div>
        ) : (
          <p className="text-[13px] text-(--text-muted)">{room.myReview ? `${partner} hasn't reviewed you yet.` : "Leave your review first to see theirs."}</p>
        )}
      </div>
    </div>
  );
}

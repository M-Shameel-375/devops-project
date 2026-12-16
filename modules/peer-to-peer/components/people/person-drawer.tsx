"use client";

import { ArrowLeftRight, ExternalLink, GraduationCap, MapPin, MessagesSquare, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { Drawer } from "@/components/app-ui/drawer";
import { Badge, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import type { PersonProfile, PostSummary } from "@/modules/peer-to-peer/lib/swaps";
import { PairBadge, PersonAvatar, TrustLine } from "./person-bits";

function PostList({ title, icon: Icon, posts }: { title: string; icon: typeof Sparkles; posts: PostSummary[] }) {
  return (
    <section className="border-t border-(--line) p-5">
      <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold"><Icon className="text-(--primary-text)" size={15} /> {title}</h3>
      {posts.length ? (
        <ul className="grid gap-2">
          {posts.map((post) => (
            <li className="rounded-lg bg-(--surface-2) px-3 py-2" key={post.listingId}>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {post.skill.name} <Badge>{labelFor(SKILL_LEVELS, post.skill.level)}</Badge>
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-(--text-muted)">
                <ArrowLeftRight size={12} />
                {post.type === "teach" ? "Wants " : "Offers "}
                {post.exchange.length ? post.exchange.map((skill) => skill.name).join(", ") : post.openToAny ? "anything" : "nothing specific yet"}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-(--text-subtle)">Nothing posted.</p>
      )}
    </section>
  );
}

function DrawerBody({ personId, onRequest }: { personId: string; onRequest: (profile: PersonProfile) => void }) {
  const load = useCallback(() => appFetch<PersonProfile>(`/api/people/${personId}`), [personId]);
  const { data, error, loading } = useApiData(load, `/api/people/${personId}`);

  if (error) return <ErrorNote message={error} />;
  if (loading && !data) return <RowsSkeleton label="Loading profile" rows={5} />;
  if (!data) return null;

  const { person } = data;

  return (
    <>
      <header className="border-b border-(--line) bg-linear-to-b from-(--primary-soft) to-transparent p-5 pr-14 dark:bg-none">
        <PersonAvatar person={person} size="lg" />
        <h2 className="mt-3 font-heading text-xl font-semibold wrap-anywhere">{person.name}</h2>
        {person.headline && <p className="mt-0.5 text-sm wrap-anywhere text-(--text-muted)">{person.headline}</p>}
        {person.location && <p className="mt-0.5 flex items-center gap-1 text-[13px] text-(--text-subtle)"><MapPin size={12} /> {person.location}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TrustLine person={person} />
          {data.stats.reviewCount > 0 && <span className="inline-flex items-center gap-1 text-xs text-(--text-muted)"><Star className="fill-current text-(--warning)" size={12} /> {data.stats.avgRating.toFixed(1)} ({data.stats.reviewCount})</span>}
          <PairBadge status={data.pairStatus} />
        </div>
        <Link className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-(--primary-text) hover:underline" href={`/people/${person.username || person.id}`}>
          View full profile <ExternalLink size={13} />
        </Link>
      </header>

      {data.bio && <p className="p-5 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{data.bio}</p>}
      <PostList icon={Sparkles} posts={data.posts.filter((post) => post.type === "teach")} title="Swap posts" />
      {data.posts.some((post) => post.type === "learn") && <PostList icon={GraduationCap} posts={data.posts.filter((post) => post.type === "learn")} title="Wants to learn" />}

      <div className="mt-auto border-t border-(--line) p-5">
        {data.conversationId ? (
          <Button asChild className="w-full">
            <Link href={`/messages?room=${data.conversationId}`}><MessagesSquare size={16} /> Open chat</Link>
          </Button>
        ) : data.pairStatus === "none" && !data.blocked ? (
          <Button className="w-full" onClick={() => onRequest(data)} type="button">
            <ArrowLeftRight size={16} /> Request a swap
          </Button>
        ) : (
          <Button asChild className="w-full" variant="outline">
            <Link href="/swaps">Open swap requests</Link>
          </Button>
        )}
      </div>
    </>
  );
}

/** A member's public profile, opened from the feed, matches or search. */
export function PersonDrawer({ personId, onClose, onRequest }: { personId: string | null; onClose: () => void; onRequest: (profile: PersonProfile) => void }) {
  return (
    <Drawer label="Member profile" onClose={onClose} open={Boolean(personId)}>
      {personId && <DrawerBody key={personId} onRequest={onRequest} personId={personId} />}
    </Drawer>
  );
}

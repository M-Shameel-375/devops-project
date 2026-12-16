"use client";

import { ArrowLeftRight, ArrowRight, Eye, MapPin, MessagesSquare, Pencil, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { ErrorNote, formatDateTime, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";
import type { ListingDetail, ProfilePost } from "@/modules/peer-to-peer/lib/swaps";
import { Chip, PageTitle, Panel, RatingText, SkillTile } from "@/shared/ui/page-parts";
import { requestTargetFor } from "./explore-view";
import { FactGrid, inReturnText, TradeBox } from "./listing-parts";

const PAIR_TEXT = { sent: "You've sent a request", received: "They've asked you. Answer in Swap requests.", active: "You're already swapping. You can add this skill as another swap, with its own plan." } as const;

/** What you can do with this post: request it, see where you stand, or edit your own. */
function NextStep({ detail, onRequest }: { detail: ListingDetail; onRequest: () => void }) {
  const first = detail.item.person.name.split(" ")[0];
  if (detail.mine) return <Button asChild className="w-full"><Link href={`/skills/${detail.item.listingId}/edit`}><Pencil size={15} /> Edit your post</Link></Button>;
  if (detail.pairStatus === "active") {
    return (
      <>
        <p className="text-sm text-(--text-muted)">{PAIR_TEXT.active}</p>
        <Button asChild className="w-full"><Link href={detail.conversationId ? `/messages?room=${detail.conversationId}` : "/messages"}><MessagesSquare size={15} /> Open chat with {first}</Link></Button>
        <Button className="w-full" onClick={onRequest} type="button" variant="outline"><ArrowLeftRight size={15} /> Swap this skill too</Button>
      </>
    );
  }
  if (detail.pairStatus !== "none") {
    return (
      <>
        <p className="text-sm text-(--text-muted)">{PAIR_TEXT[detail.pairStatus]}</p>
        <Button asChild className="w-full" variant="outline"><Link href="/swaps">Go to Swap requests</Link></Button>
      </>
    );
  }
  return (
    <>
      <p className="text-sm text-(--text-muted)">Send {first} a request. You choose the skills on both sides and can add a short note.</p>
      <Button className="w-full" onClick={onRequest} size="lg" type="button"><ArrowLeftRight size={16} /> Request swap</Button>
    </>
  );
}

function MorePost({ post }: { post: ProfilePost }) {
  return (
    <Link className="group flex items-center gap-3 rounded-xl border border-(--line) bg-(--surface) p-3.5 transition-[border-color,box-shadow] duration-150 hover:border-(--primary-soft-line) hover:shadow-(--shadow-sm)" href={`/explore/${post.listingId}`}>
      <SkillTile name={post.skill.name} size={40} />
      <span className="grid min-w-0 flex-1">
        <strong className="truncate text-sm">{post.skill.name}</strong>
        <small className="truncate text-[13px] text-(--text-muted)">{post.type === "teach" ? "Teaches" : "Wants to learn"} · back: {inReturnText(post)}</small>
      </span>
      <ArrowRight className="shrink-0 text-(--text-subtle) transition-transform duration-150 group-hover:translate-x-0.5" size={16} />
    </Link>
  );
}

/** A post on its own page: everything about it, who posted it, and their other posts. */
export function ListingView({ id }: { id: string }) {
  const load = useCallback(() => appFetch<ListingDetail>(`/api/explore/${id}`), [id]);
  const { data, setData, error, loading } = useApiData(load, `/api/explore/${id}`);
  const [target, setTarget] = useState<RequestTarget | null>(null);
  const back = <Link className="text-(--primary-text) hover:underline" href="/explore">Explore</Link>;

  if (error && !data) return <><PageTitle description="It may have been paused or removed." eyebrow={back} title="Post not found" /><ErrorNote message={error} /></>;
  if (loading && !data) return <><PageTitle description="Loading the post." eyebrow={back} title="Skill details" /><Panel><RowsSkeleton label="Loading" rows={6} /></Panel></>;
  if (!data) return null;

  const { item } = data;
  const teaches = item.type === "teach";
  const first = item.person.name.split(" ")[0];

  return (
    <>
      <PageTitle description={`${teaches ? "Teaches" : "Wants to learn"} · ${item.skill.category}`} eyebrow={<>{back} <span className="text-(--text-subtle)">/ {item.skill.name}</span></>} title={item.skill.name} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel>
          <div className="flex flex-wrap items-center gap-4">
            <SkillTile name={item.skill.name} size={64} />
            <div className="min-w-0">
              <Chip tone={teaches ? "brand" : "neutral"}>{teaches ? `${first} can teach this` : `${first} wants to learn this`}</Chip>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-(--text-muted)">
                <span>Posted {formatDateTime(item.createdAt)}</span>
                <span className="inline-flex items-center gap-1"><Eye size={13} /> {data.views} {data.views === 1 ? "view" : "views"}</span>
              </p>
            </div>
          </div>

          <h2 className="mt-6 text-sm font-semibold text-(--text)">{teaches ? "What they'll teach" : "What they want to learn"}</h2>
          <p className={item.description ? "mt-2 text-base leading-relaxed wrap-anywhere whitespace-pre-line" : "mt-2 text-(--text-subtle) italic"}>{item.description || "No description yet."}</p>

          <h2 className="mt-6 mb-2 text-sm font-semibold text-(--text)">Details</h2>
          <FactGrid post={item} />

          <h2 className="mt-6 mb-2 text-sm font-semibold text-(--text)">The swap</h2>
          <TradeBox post={item} />
        </Panel>

        <div className="grid gap-5 lg:sticky lg:top-24">
          <Panel>
            <div className="grid gap-3">
              <NextStep detail={data} onRequest={() => setTarget(requestTargetFor(item))} />
            </div>
          </Panel>

          <Panel>
            <div className="flex items-center gap-3">
              <PersonAvatar person={item.person} size="lg" />
              <div className="min-w-0">
                <h2 className="truncate font-heading text-lg font-semibold">{item.person.name}</h2>
                {item.person.headline && <p className="truncate text-sm text-(--text-muted)">{item.person.headline}</p>}
                <RatingText rating={item.person.rating} sessions={item.person.sessions} />
              </div>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-(--text-muted)">
              <span className="inline-flex items-center gap-1 font-semibold"><ShieldCheck size={14} /> Trust {Math.round(item.person.trust)}</span>
              {item.person.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {item.person.location}</span>}
            </p>
            {data.bio && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-(--text-muted)">{data.bio}</p>}
            {!data.mine && <Button asChild className="mt-4 w-full" variant="outline"><Link href={`/people/${item.person.username}`}>View full profile</Link></Button>}
          </Panel>
        </div>
      </div>

      {data.morePosts.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-heading text-lg font-semibold">More from {data.mine ? "you" : first}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.morePosts.map((post) => <MorePost key={post.listingId} post={post} />)}
          </div>
        </section>
      )}

      <RequestModal
        onClose={() => setTarget(null)}
        onSent={() => {
          void refreshData();
          // Shown as sent straight away, without loading the post again (that would count another view).
          setData((current) => (current ? { ...current, pairStatus: "sent" } : current));
        }}
        target={target}
      />
    </>
  );
}

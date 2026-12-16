"use client";

import { ArrowLeft, ArrowLeftRight, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Globe2, GraduationCap, MapPin, MessagesSquare, Monitor, ShieldCheck, Sparkles, Star, Users, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Avatar, Badge, ErrorNote, formatDate, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { labelFor, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import type { PersonProfile, ProfilePost } from "@/modules/peer-to-peer/lib/swaps";
import { PairBadge, PersonAvatar } from "./person-bits";
import { LINK_LABELS, linkKind } from "@/shared/account/portfolio";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";
import { Card } from "@/shared/ui/page-parts";

function Stat({ icon: Icon, label, value, note }: { icon: typeof Star; label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-(--line) bg-(--surface) p-3.5 transition-colors duration-150 hover:border-(--line-strong)">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-(--text-subtle)"><Icon size={13} /> {label}</p>
      <p className="mt-1 font-heading text-xl font-semibold tabular-nums">{value}</p>
      {note && <p className="text-xs text-(--text-muted)">{note}</p>}
    </div>
  );
}

function PostCard({ post }: { post: ProfilePost }) {
  const teaching = post.type === "teach";

  return (
    <li className="rounded-xl border border-(--line) bg-(--surface) p-4 transition-shadow duration-200 hover:shadow-(--shadow-md)">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="grid min-w-0">
          <small className="flex items-center gap-1 text-xs font-semibold text-(--text-subtle)">
            {teaching ? <Sparkles size={12} /> : <GraduationCap size={12} />} {teaching ? "Teaches" : "Wants to learn"}
          </small>
          <strong className="font-heading text-base font-semibold">{post.skill.name}</strong>
          <small className="text-[13px] text-(--text-muted)">{post.skill.category}</small>
        </span>
        <span className="flex flex-wrap gap-1.5">
          <Badge>{labelFor(SKILL_LEVELS, post.skill.level)}</Badge>
          {post.years ? <Badge>{post.years} yr{post.years === 1 ? "" : "s"}</Badge> : null}
        </span>
      </div>

      <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-(--surface-2) px-3 py-2 text-[13px]">
        <ArrowLeftRight className="mt-0.5 shrink-0 text-(--primary-text)" size={13} />
        <span>
          <span className="text-(--text-muted)">{teaching ? "Wants in return: " : "Can teach back: "}</span>
          <strong className="font-semibold">{post.exchange.length ? post.exchange.map((skill) => skill.name).join(", ") : post.openToAny ? "Open to anything" : "Not set"}</strong>
          {post.exchange.length > 0 && post.openToAny && <span className="text-(--text-muted)">, or anything else</span>}
        </span>
      </p>

      {post.description && <p className="mt-3 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{post.description}</p>}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-(--text-subtle)">
        <span className="inline-flex items-center gap-1"><Clock3 size={12} /> {labelFor(SESSION_LENGTHS, String(post.sessionMinutes))}</span>
        <span className="inline-flex items-center gap-1"><Monitor size={12} /> {labelFor(SESSION_FORMATS, post.format)}</span>
        <span className="inline-flex items-center gap-1"><Globe2 size={12} /> {post.languages.map((language) => labelFor(POST_LANGUAGES, language)).join(", ")}</span>
        <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Posted {formatDate(post.createdAt)}</span>
      </div>
    </li>
  );
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span aria-label={`${value} out of 5`} className="flex gap-0.5 text-(--warning)">
      {Array.from({ length: 5 }, (_, index) => <Star className={index < Math.round(value) ? "fill-current" : "opacity-30"} key={index} size={size} />)}
    </span>
  );
}

export function ProfileView({ personId }: { personId: string }) {
  const load = useCallback(() => appFetch<PersonProfile>(`/api/people/${personId}`), [personId]);
  const { data, error, loading } = useApiData(load, `/api/people/${personId}`);
  const [target, setTarget] = useState<RequestTarget | null>(null);
  const username = data?.person.username;

  // An old link with the id shows the username address instead, without reloading.
  useEffect(() => {
    if (username && personId !== username && window.location.pathname.startsWith("/people/")) {
      window.history.replaceState(null, "", `/people/${username}`);
    }
  }, [personId, username]);

  const back = (
    <Link className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href="/explore">
      <ArrowLeft size={15} /> Explore
    </Link>
  );

  if (error) return <>{back}<ErrorNote message={error} /></>;
  if (loading && !data) return <>{back}<Card><RowsSkeleton label="Loading profile" rows={6} /></Card></>;
  if (!data) return null;

  const { person, stats } = data;
  const firstName = person.name.split(" ")[0];
  const teaches = data.teaches;
  const learns = data.learns;

  const action = data.blocked ? (
    <Badge tone="danger">Blocked</Badge>
  ) : data.conversationId ? (
    <span className="flex flex-wrap gap-2">
      <Button onClick={() => setTarget({ personId: person.id, personName: person.name })} type="button" variant="outline"><Plus size={16} /> Add a skill swap</Button>
      <Button asChild><Link href={`/messages?room=${data.conversationId}`}><MessagesSquare size={16} /> Open chat</Link></Button>
    </span>
  ) : data.pairStatus === "none" ? (
    <Button onClick={() => setTarget({ personId: person.id, personName: person.name })} type="button"><ArrowLeftRight size={16} /> Request a swap</Button>
  ) : (
    <Button asChild variant="outline"><Link href="/swaps">Open swap requests</Link></Button>
  );

  return (
    <>
      {back}

      <Card className="relative overflow-hidden">
        <div aria-hidden="true" className="relative aspect-[5/1] min-h-24 bg-[repeating-linear-gradient(135deg,var(--surface-2)_0_14px,var(--surface-3)_14px_15px)]">
          {data.bannerUrl && <Image alt="" className="object-cover" fill priority sizes="(min-width: 1024px) 70vw, 100vw" src={data.bannerUrl} />}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-5">
          {/* Only the photo overlaps the banner; the name sits below it, so it is never covered. */}
          <div className="flex min-w-0 items-start gap-4">
            <span className="relative z-10 -mt-10 shrink-0 rounded-full border-4 border-(--surface) bg-(--surface)"><PersonAvatar person={person} size="lg" /></span>
            <span className="grid min-w-0 pt-2">
              <h1 className="font-heading text-[1.7rem] leading-tight font-semibold tracking-[-0.02em] wrap-anywhere">{person.name}</h1>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-(--text-muted)">
                {data.username && <span>@{data.username}</span>}
                {person.location && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {person.location}</span>}
                {data.joinedAt && <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Joined {formatDate(data.joinedAt)}</span>}
                <span className="inline-flex items-center gap-1">
                  <span className={person.online ? "size-2 rounded-full bg-(--success)" : "size-2 rounded-full bg-(--text-subtle)"} /> {person.online ? "Online now" : "Offline"}
                </span>
              </span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PairBadge status={data.pairStatus} />
            {action}
          </div>
        </div>
        {(person.headline || data.links.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-(--line) px-5 py-3">
            {person.headline && <p className="min-w-0 flex-1 text-base font-medium wrap-anywhere">{person.headline}</p>}
            {data.links.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {data.links.map((link) => (
                  <li key={link.url}>
                    <a className="inline-flex items-center gap-1 rounded-full border border-(--line) px-2.5 py-1 text-[13px] font-semibold transition-colors duration-150 hover:border-(--line-strong) hover:bg-(--surface-2)" href={link.url} rel="noopener noreferrer nofollow" target="_blank">
                      {link.label || LINK_LABELS[linkKind(link.url)]} <ArrowUpRight size={12} />
                    </a>
                  </li>
                ))}
                {data.publicPage && data.username && (
                  <li><a className="inline-flex items-center gap-1 rounded-full bg-(--primary-soft) px-2.5 py-1 text-[13px] font-semibold text-(--on-primary-soft)" href={`/u/${data.username}`} target="_blank">Public portfolio <ArrowUpRight size={12} /></a></li>
                )}
              </ul>
            )}
          </div>
        )}
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={ShieldCheck} label="Trust Score" note="Grows with good swaps" value={String(person.trust)} />
        <Stat icon={Star} label="Rating" note={stats.reviewCount ? `${stats.reviewCount} review${stats.reviewCount === 1 ? "" : "s"}` : "No reviews yet"} value={stats.reviewCount ? stats.avgRating.toFixed(1) : "–"} />
        <Stat icon={CheckCircle2} label="Sessions done" note="Completed with partners" value={String(stats.completedSessions)} />
        <Stat icon={Users} label="Active swaps" note="Learning right now" value={String(stats.activeSwaps)} />
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          {data.bio && (
            <Card className="p-5">
              <h2 className="mb-2 text-sm font-semibold">About {firstName}</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line wrap-anywhere text-(--text-muted)">{data.bio}</p>
            </Card>
          )}

          {data.portfolio.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold">Projects and proof of work</h2>
              <ol className="grid gap-3">
                {data.portfolio.map((item, index) => (
                  <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 rounded-xl border border-(--line) bg-(--surface) p-4" key={item.id}>
                    <span className="font-serif text-2xl leading-none text-(--text-subtle) italic">{String(index + 1).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <h3 className="flex items-start justify-between gap-3 text-base font-semibold">
                        {item.title}
                        {item.url && <a className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href={item.url} rel="noopener noreferrer nofollow" target="_blank">Open <ArrowUpRight size={13} /></a>}
                      </h3>
                      {item.description && <p className="mt-1 text-sm leading-relaxed text-(--text-muted)">{item.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section>
            <h2 className="mb-2 text-sm font-semibold">Swap posts</h2>
            {data.posts.length ? <ul className="grid gap-3">{data.posts.map((post) => <PostCard key={post.listingId} post={post} />)}</ul> : <Card className="p-5 text-sm text-(--text-muted)">{firstName} has no live posts right now.</Card>}
          </section>

          <section>
            <h2 className="mb-2 flex scroll-mt-24 items-center gap-2 text-sm font-semibold" id="reviews">Reviews {stats.reviewCount > 0 && <Stars value={stats.avgRating} />}</h2>
            {data.reviews.length ? (
              <ul className="grid gap-3">
                {data.reviews.map((review, index) => (
                  <li className="rounded-xl border border-(--line) bg-(--surface) p-4" key={`${review.createdAt}-${index}`}>
                    <div className="flex items-center gap-3">
                      <Avatar initials={review.reviewer.initials} size="sm" url={review.reviewer.avatarUrl} />
                      <span className="grid min-w-0 flex-1"><strong className="truncate text-[13px] font-semibold">{review.reviewer.name}</strong><small className="text-xs text-(--text-subtle)">{formatDate(review.createdAt)}</small></span>
                      <Stars value={review.stars} />
                    </div>
                    {review.body && <p className="mt-2 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{review.body}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <Card className="p-5 text-sm text-(--text-muted)">No reviews yet. Reviews appear after completed sessions.</Card>
            )}
          </section>
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-22">
          <Card className="p-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Sparkles className="text-(--primary-text)" size={15} /> Can teach</h2>
            {teaches.length ? <div className="flex flex-wrap gap-1.5">{teaches.map((skill) => <Badge key={skill.skillId} tone="primary">{skill.name}</Badge>)}</div> : <p className="text-[13px] text-(--text-subtle)">Nothing listed.</p>}
            <h2 className="mt-4 mb-2 flex items-center gap-2 text-sm font-semibold"><GraduationCap className="text-(--primary-text)" size={15} /> Wants to learn</h2>
            {learns.length || data.openToAny ? (
              <div className="flex flex-wrap gap-1.5">
                {learns.map((skill) => <Badge key={skill.skillId} tone="info">{skill.name}</Badge>)}
                {data.openToAny && <Badge>Open to anything</Badge>}
              </div>
            ) : (
              <p className="text-[13px] text-(--text-subtle)">Nothing listed.</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 text-sm font-semibold">Availability</h2>
            {data.availability.length ? <div className="flex flex-wrap gap-1.5">{data.availability.map((slot) => <Badge key={slot}>{labelFor(SKILL_AVAILABILITY, slot)}</Badge>)}</div> : <p className="text-[13px] text-(--text-subtle)">Not shared.</p>}
            <h2 className="mt-4 mb-2 text-sm font-semibold">Languages</h2>
            {data.languages.length ? <div className="flex flex-wrap gap-1.5">{data.languages.map((language) => <Badge key={language}>{labelFor(POST_LANGUAGES, language)}</Badge>)}</div> : <p className="text-[13px] text-(--text-subtle)">Not shared.</p>}
          </Card>
        </aside>
      </div>

      <RequestModal onClose={() => setTarget(null)} onSent={() => void refreshData()} target={target} />
    </>
  );
}

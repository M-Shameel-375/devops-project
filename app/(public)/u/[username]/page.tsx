import { ArrowRight, ArrowUpRight, Award, BookOpen, Briefcase, CalendarDays, CheckCircle2, Circle, FolderGit2, GraduationCap, Link2, MapPin, Mic, PencilLine, ShieldCheck, Sparkles, Star, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { labelFor, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import { loadPublicProfile } from "@/modules/peer-to-peer/server/public-profile";
import { LINK_LABELS, linkKind, PORTFOLIO_KINDS, type PortfolioKind } from "@/shared/account/portfolio";
import { getAppUser } from "@/shared/auth/user-auth";

const KIND_ICONS: Record<PortfolioKind, LucideIcon> = { project: FolderGit2, work: Briefcase, certificate: GraduationCap, award: Award, talk: Mic };

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await loadPublicProfile((await params).username);
  if (!profile) return { title: "Portfolio not found | Skill-Verse", robots: { index: false } };
  const description = profile.headline || `${profile.name}'s skills, projects and reviews on Skill-Verse.`;
  return {
    title: `${profile.name} | Skill-Verse portfolio`,
    description,
    openGraph: { title: `${profile.name} on Skill-Verse`, description, images: profile.bannerUrl ? [profile.bannerUrl] : undefined },
  };
}

const monthYear = (value: string) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(value));
const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** A member's public portfolio. Anyone with the link can view it; only they can turn it on. */
export default async function PublicPortfolioPage({ params }: Props) {
  const profile = await loadPublicProfile((await params).username);
  if (!profile) notFound();
  const first = profile.name.split(" ")[0];
  // The owner sees what's missing and where to add it; visitors see friendly placeholders.
  const owner = (await getAppUser())?.id === profile.id;
  const sections = PORTFOLIO_KINDS.map((kind) => ({ ...kind, items: profile.portfolio.filter((item) => item.kind === kind.value) })).filter((section) => section.items.length > 0);
  const checklist = [
    { done: Boolean(profile.bio), label: "Write a short about", href: "/account/profile" },
    { done: Boolean(profile.headline), label: "Add a headline", href: "/account/profile" },
    { done: profile.teaches.length > 0, label: "List a skill you can teach", href: "/skills/new" },
    { done: profile.portfolio.length > 0, label: "Add projects, experience or certificates", href: "/account/profile#portfolio" },
    { done: profile.links.length > 0, label: "Link your GitHub, LinkedIn or website", href: "/account/profile#portfolio" },
    { done: Boolean(profile.bannerUrl), label: "Upload a banner", href: "/account/profile#portfolio" },
  ];
  const doneCount = checklist.filter((item) => item.done).length;

  return (
    <div className="min-h-svh bg-(--bg) text-(--text)">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Link aria-label="Skill-Verse home" href="/"><Brand /></Link>
        <Button asChild className="rounded-full" size="sm" variant="outline"><Link href="/signup">Join Skill-Verse</Link></Button>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        {owner && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--primary-soft-line) bg-(--primary-soft) px-4 py-3 text-sm text-(--on-primary-soft)">
            <span className="flex items-center gap-2 font-semibold"><PencilLine size={16} /> This is your public page. Visitors see it like this.</span>
            <Button asChild className="rounded-full" size="sm"><Link href="/account/profile#portfolio">Edit page</Link></Button>
          </div>
        )}

        {/* Banner and identity */}
        <section className="overflow-hidden rounded-xl border border-(--line) bg-(--surface)">
          <div className="relative aspect-[4/1] min-h-32 bg-[repeating-linear-gradient(135deg,var(--surface-2)_0_14px,var(--surface-3)_14px_15px)]">
            {profile.bannerUrl && <Image alt="" className="object-cover" fill priority sizes="(min-width: 1024px) 64rem, 100vw" src={profile.bannerUrl} />}
          </div>
          <div className="flex flex-wrap items-end gap-5 px-6 pb-6 sm:px-8">
            <span className="relative -mt-12 grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-(--surface) bg-(--primary-soft) font-heading text-2xl font-semibold text-(--on-primary-soft) sm:size-28">
              {profile.avatarUrl ? <Image alt="" className="object-cover" fill sizes="112px" src={profile.avatarUrl} /> : profile.initials}
            </span>
            <div className="min-w-0 flex-1 pt-4">
              <h1 className="font-heading text-[clamp(1.9rem,4vw,2.6rem)] leading-tight font-semibold tracking-[-0.03em]">{profile.name}</h1>
              {profile.headline && <p className="mt-1 text-lg text-(--text-muted)">{profile.headline}</p>}
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-(--text-subtle)">
                <span>@{profile.username}</span>
                {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {profile.location}</span>}
                <span className="inline-flex items-center gap-1"><CalendarDays size={13} /> Joined {monthYear(profile.joinedAt)}</span>
              </p>
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="grid content-start gap-10">
            {owner && doneCount < checklist.length && (
              <section className="rounded-xl border border-dashed border-(--line-strong) bg-(--surface) p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-lg font-semibold">Make this page yours</h2>
                  <span className="text-[13px] font-semibold text-(--text-muted) tabular-nums">{doneCount} of {checklist.length} done</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)"><span className="block h-full rounded-full bg-(--primary-solid)" style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
                <ul className="mt-4 grid gap-1 sm:grid-cols-2">
                  {checklist.map((item) => (
                    <li key={item.label}>
                      <Link className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors duration-150 hover:bg-(--surface-2)" href={item.href}>
                        {item.done ? <CheckCircle2 className="shrink-0 text-(--success)" size={17} /> : <Circle className="shrink-0 text-(--text-subtle)" size={17} />}
                        <span className={item.done ? "text-(--text-muted) line-through" : "font-semibold"}>{item.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h2 className="font-hand text-2xl text-(--primary-text)">about</h2>
              {profile.bio ? (
                <p className="mt-2 text-lg leading-relaxed whitespace-pre-line">{profile.bio}</p>
              ) : (
                <p className="mt-2 rounded-xl border border-(--line) bg-(--surface) p-5 text-base text-(--text-muted)">
                  {first} is just getting started on Skill-Verse{profile.teaches.length ? ` and can teach ${profile.teaches.map((skill) => skill.name).slice(0, 3).join(", ")}` : ""}. Swap a skill with {first} to learn together.
                </p>
              )}
            </section>

            {(profile.teaches.length > 0 || profile.learns.length > 0) && (
              <section>
                <h2 className="font-hand text-2xl text-(--primary-text)">skills {first} shares</h2>
                {profile.teaches.length > 0 && (
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                    {profile.teaches.map((skill) => (
                      <li className="rounded-xl border border-(--line) bg-(--surface) p-4 transition-colors duration-200 hover:border-(--line-strong)" key={skill.name}>
                        <div className="flex items-start justify-between gap-3">
                          <span className="grid min-w-0">
                            <strong className="truncate font-heading text-lg font-semibold">{skill.name}</strong>
                            {skill.category && <small className="text-[13px] text-(--text-subtle)">{skill.category}</small>}
                          </span>
                          <span className="shrink-0 rounded-full bg-(--primary-soft) px-2.5 py-0.5 text-xs font-semibold text-(--on-primary-soft)">{labelFor(SKILL_LEVELS, skill.level)}</span>
                        </div>
                        {skill.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-(--text-muted)">{skill.description}</p>}
                        {skill.years ? <p className="mt-2 text-[13px] text-(--text-subtle)">{skill.years} {skill.years === 1 ? "year" : "years"} of experience</p> : null}
                      </li>
                    ))}
                  </ul>
                )}
                {profile.learns.length > 0 && (
                  <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-(--text-muted)">
                    <BookOpen size={15} /> Learning next:
                    {profile.learns.map((name) => <span className="rounded-full border border-(--line) bg-(--surface) px-2.5 py-0.5 text-[13px] font-semibold text-(--text)" key={name}>{name}</span>)}
                  </p>
                )}
              </section>
            )}

            {sections.map((section) => {
              const Icon = KIND_ICONS[section.value];
              return (
                <section key={section.value}>
                  <h2 className="font-hand text-2xl text-(--primary-text)">{section.section.toLowerCase()}</h2>
                  <ol className="mt-3 grid gap-3">
                    {section.items.map((item) => (
                      <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 rounded-xl border border-(--line) bg-(--surface) p-5 transition-colors duration-200 hover:border-(--line-strong)" key={item.id}>
                        <span className="grid size-10 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={18} /></span>
                        <div className="min-w-0">
                          <h3 className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 font-heading text-lg font-semibold">
                            <span className="min-w-0">{item.title}{item.year && <span className="ml-2 align-middle text-[13px] font-medium text-(--text-subtle)">{item.year}</span>}</span>
                            {item.url && (
                              <a className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href={item.url} rel="noopener noreferrer nofollow" target="_blank">
                                {host(item.url)} <ArrowUpRight size={14} />
                              </a>
                            )}
                          </h3>
                          {item.description && <p className="mt-1.5 text-base leading-relaxed text-(--text-muted)">{item.description}</p>}
                          {item.tags.length > 0 && (
                            <ul className="mt-2.5 flex flex-wrap gap-1.5">
                              {item.tags.map((tag) => <li className="rounded-md bg-(--surface-2) px-2 py-0.5 text-xs font-semibold text-(--text-muted)" key={tag}>{tag}</li>)}
                            </ul>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}

            {profile.portfolio.length === 0 && (
              <section className="grid justify-items-center gap-2 rounded-xl border border-dashed border-(--line-strong) px-6 py-10 text-center">
                <span className="grid size-12 place-items-center rounded-xl bg-(--surface-2) text-(--text-muted)"><FolderGit2 size={22} /></span>
                <p className="font-heading text-lg font-semibold">{owner ? "Show what you've made" : "No projects yet"}</p>
                <p className="max-w-sm text-sm text-(--text-muted)">{owner ? "Add projects, work, certificates or talks. Each kind gets its own section here." : `When ${first} adds projects, experience or certificates, they'll show here.`}</p>
                {owner && <Button asChild className="mt-1 rounded-full" size="sm"><Link href="/account/profile#portfolio">Add your first entry</Link></Button>}
              </section>
            )}

            {profile.reviews.length > 0 && (
              <section>
                <h2 className="font-hand text-2xl text-(--primary-text)">what swap partners say</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {profile.reviews.map((review, index) => (
                    <figure className="rounded-xl border border-(--line) bg-(--surface) p-5" key={index}>
                      <span aria-label={`${review.stars} out of 5`} className="flex gap-0.5">
                        {Array.from({ length: 5 }, (_, star) => <Star className={star < review.stars ? "fill-current text-(--warning)" : "text-(--line-strong)"} key={star} size={14} />)}
                      </span>
                      <blockquote className="mt-2 font-serif text-xl leading-snug italic">&ldquo;{review.body}&rdquo;</blockquote>
                      <figcaption className="mt-2 text-[13px] text-(--text-subtle)">{review.by}, {monthYear(review.at)}</figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}
            {profile.reviews.length === 0 && (
              <section>
                <h2 className="font-hand text-2xl text-(--primary-text)">what swap partners say</h2>
                <p className="mt-2 flex items-center gap-2 text-sm text-(--text-muted)"><Star className="shrink-0 text-(--line-strong)" size={16} /> No reviews yet. Reviews appear after completed swap sessions.</p>
              </section>
            )}
          </div>

          <aside className="grid content-start gap-5">
            <section className="rounded-xl border border-(--line) bg-(--surface) p-5">
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div><dt className="text-xs text-(--text-subtle)">Sessions</dt><dd className="font-heading text-2xl font-semibold">{profile.stats.sessions}</dd></div>
                <div><dt className="text-xs text-(--text-subtle)">Rating</dt><dd className="font-heading text-2xl font-semibold">{profile.stats.reviews ? profile.stats.rating.toFixed(1) : "–"}</dd></div>
                <div><dt className="text-xs text-(--text-subtle)">Trust</dt><dd className="font-heading text-2xl font-semibold">{profile.stats.trust}</dd></div>
              </dl>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-(--text-subtle)"><ShieldCheck size={13} /> From real sessions and reviews on Skill-Verse.</p>
            </section>

            {profile.teaches.length > 0 && (
              <section className="rounded-xl border border-(--line) bg-(--surface) p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="text-(--primary-text)" size={15} /> Can teach</h2>
                <ul className="mt-3 grid gap-2">
                  {profile.teaches.map((skill) => (
                    <li className="flex items-center justify-between gap-2 text-sm" key={skill.name}>
                      <span className="font-semibold">{skill.name}</span>
                      <span className="text-xs text-(--text-subtle)">{labelFor(SKILL_LEVELS, skill.level)}</span>
                    </li>
                  ))}
                </ul>
                {profile.learns.length > 0 && <p className="mt-4 border-t border-(--line) pt-3 text-[13px] text-(--text-muted)">Learning next: {profile.learns.join(", ")}</p>}
              </section>
            )}

            {profile.teaches.length === 0 && (
              <section className="rounded-xl border border-dashed border-(--line-strong) p-5 text-sm text-(--text-muted)">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-(--text)"><Sparkles className="text-(--primary-text)" size={15} /> Can teach</h2>
                <p className="mt-2">{owner ? "List a skill you can teach, so people know what to swap with you." : `${first} hasn't listed a skill to teach yet.`}</p>
                {owner && <Link className="mt-2 inline-flex items-center gap-1 font-semibold text-(--primary-text) hover:underline" href="/skills/new">Add a skill <ArrowRight size={14} /></Link>}
              </section>
            )}

            {profile.links.length > 0 && (
              <section className="rounded-xl border border-(--line) bg-(--surface) p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Link2 size={15} /> Elsewhere</h2>
                <ul className="mt-3 grid gap-1">
                  {profile.links.map((link) => (
                    <li key={link.url}>
                      <a className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-(--surface-2)" href={link.url} rel="noopener noreferrer nofollow me" target="_blank">
                        <span className="font-semibold">{link.label || LINK_LABELS[linkKind(link.url)]}</span>
                        <span className="flex min-w-0 items-center gap-1 text-xs text-(--text-subtle)"><span className="truncate">{host(link.url)}</span> <ArrowUpRight className="shrink-0" size={13} /></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-xl bg-(--primary-solid) p-5 text-(--on-primary)">
              <p className="font-heading text-lg leading-snug font-semibold">Want to learn from {first}?</p>
              <p className="mt-1 text-sm opacity-85">Join Skill-Verse for free and send a swap request.</p>
              <Button asChild className="mt-4 w-full rounded-full" variant="secondary"><Link href="/signup">Join and swap <ArrowRight size={15} /></Link></Button>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

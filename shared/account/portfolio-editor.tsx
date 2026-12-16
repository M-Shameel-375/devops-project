"use client";

import { Check, Copy, ExternalLink, Globe, ImagePlus, Loader2, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { isLocalImage } from "@/lib/image-src";
import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { type PortfolioData, type PortfolioItem, type ProfileLink } from "@/shared/account/portfolio";
import { PortfolioEntries } from "@/shared/account/portfolio-entries";
import { PortfolioLinks } from "@/shared/account/portfolio-links";
import { uploadToStorage } from "@/shared/uploads/storage-upload";
import { Card, CardHeader } from "@/shared/ui/page-parts";

const BANNER_TYPES = ["image/png", "image/jpeg", "image/webp"];
const BANNER_MAX = 4 * 1024 * 1024;

/** Banner, links, projects and the public page, for your own profile. */
export function PortfolioEditor() {
  const load = useCallback(() => appFetch<PortfolioData>("/api/me/portfolio"), []);
  const { data, error, loading } = useApiData(load, "/api/me/portfolio");

  if (error) return <ErrorNote message={error} />;
  if (loading && !data) return <Card><RowsSkeleton label="Loading your portfolio" rows={3} /></Card>;
  if (!data) return null;
  return <Editor initial={data} key={data.username} />;
}

function Editor({ initial }: { initial: PortfolioData }) {
  const [banner, setBanner] = useState(initial.bannerUrl);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [links, setLinks] = useState<ProfileLink[]>(initial.links);
  const [projects, setProjects] = useState<PortfolioItem[]>(initial.portfolio);
  const [isPublic, setIsPublic] = useState(initial.portfolioPublic);
  const [savedPublic, setSavedPublic] = useState(initial.portfolioPublic);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const publicUrl = typeof window === "undefined" ? `/u/${initial.username}` : `${window.location.origin}/u/${initial.username}`;

  async function pickBanner(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!BANNER_TYPES.includes(file.type)) return void toast.error("Choose a PNG, JPG or WebP image.");
    if (file.size > BANNER_MAX) return void toast.error("Banners can be up to 4 MB.");
    setBannerBusy(true);
    try {
      const url = await uploadToStorage(() => appFetch("/api/me/banner", { method: "POST", body: { contentType: file.type, size: file.size } }), file);
      await appFetch("/api/me/banner", { method: "PUT", body: { bannerUrl: url } });
      setBanner(url);
      toast.success("Banner updated.");
    } catch (bannerError) {
      toast.error(bannerError instanceof Error ? bannerError.message : "The banner couldn't be uploaded.");
    } finally {
      setBannerBusy(false);
    }
  }

  async function removeBanner() {
    setBannerBusy(true);
    try {
      await appFetch("/api/me/banner", { method: "PUT", body: { bannerUrl: null } });
      setBanner(null);
    } finally {
      setBannerBusy(false);
    }
  }

  /** Saves straight away. If it fails, your last saved portfolio comes back. */
  async function persist(next: { links?: ProfileLink[]; projects?: PortfolioItem[]; isPublic?: boolean }) {
    const before = { links, projects, isPublic };
    const after = { links: next.links ?? links, projects: next.projects ?? projects, isPublic: next.isPublic ?? isPublic };
    setLinks(after.links);
    setProjects(after.projects);
    setIsPublic(after.isPublic);
    setSaving(true);
    setSaveError("");
    try {
      await appFetch("/api/me/portfolio", { method: "PATCH", body: { links: after.links, portfolio: after.projects, portfolioPublic: after.isPublic } });
      setSavedPublic(after.isPublic);
      toast.success("Saved.", { id: "portfolio-saved", duration: 1500 });
    } catch (error) {
      setLinks(before.links);
      setProjects(before.projects);
      setIsPublic(before.isPublic);
      setSaveError(error instanceof Error ? error.message : "Your portfolio couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  function copyLink() {
    void navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <Card className="mt-4 scroll-mt-24" id="portfolio">
      <CardHeader description="Show your work: a banner, your links, projects, experience, certificates and achievements. They all appear on your public page." title="Portfolio" />
      <div className="grid gap-6 p-5">
        {saveError && <ErrorNote message={saveError} />}

        {/* Banner */}
        <section className="grid gap-2">
          <Label className="text-sm font-semibold">Banner</Label>
          <div className="group relative aspect-[4/1] overflow-hidden rounded-xl border border-(--line) bg-(--surface-2)">
            {banner ? (
              <Image alt="Your profile banner" className="object-cover" fill sizes="(min-width: 1024px) 60vw, 100vw" src={banner} unoptimized={isLocalImage(banner)} />
            ) : (
              <div className="grid size-full place-items-center bg-[repeating-linear-gradient(135deg,var(--surface-2)_0_12px,var(--surface-3)_12px_13px)] text-[13px] text-(--text-muted)">A wide image works best, about 1500 × 375.</div>
            )}
            <div className="absolute right-2 bottom-2 flex gap-1.5">
              <input accept={BANNER_TYPES.join(",")} className="sr-only" onChange={(event) => void pickBanner(event)} ref={fileRef} tabIndex={-1} type="file" />
              <Button disabled={bannerBusy} onClick={() => fileRef.current?.click()} size="sm" type="button" variant="outline">
                {bannerBusy ? <Loader2 className="animate-spin" size={14} /> : <ImagePlus size={14} />} {banner ? "Change" : "Add banner"}
              </Button>
              {banner && <Button aria-label="Remove banner" disabled={bannerBusy} onClick={() => void removeBanner()} size="icon-sm" type="button" variant="outline"><X size={14} /></Button>}
            </div>
          </div>
        </section>

        <PortfolioLinks links={links} onChange={(next) => void persist({ links: next })} />
        <PortfolioEntries items={projects} onChange={(next) => void persist({ projects: next })} />

        {/* Public page */}
        <section className={cn("grid gap-3 rounded-xl border p-4 transition-colors duration-200", isPublic ? "border-(--primary-soft-line) bg-(--primary-soft)/40" : "border-(--line)")}>
          <label className="flex items-center justify-between gap-4">
            <span className="flex items-start gap-3">
              <Globe className="mt-0.5 shrink-0 text-(--primary-text)" size={18} />
              <span>
                <strong className="block text-sm font-semibold">Public portfolio page</strong>
                <small className="text-[13px] text-(--text-muted)">Anyone with the link can view your portfolio, skills and reviews, even without an account. They can&apos;t message you.</small>
              </span>
            </span>
            <Switch checked={isPublic} disabled={saving} onCheckedChange={(value) => void persist({ isPublic: value })} />
          </label>
          {isPublic && (
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg border border-(--line) bg-(--surface) px-3 py-2 text-[13px]">{publicUrl}</code>
              <Button onClick={copyLink} size="sm" type="button" variant="outline">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}</Button>
              {savedPublic && <Button asChild size="sm" variant="outline"><a href={`/u/${initial.username}`} rel="noopener" target="_blank"><ExternalLink size={14} /> Open</a></Button>}
            </div>
          )}
        </section>

        <p className="flex items-center justify-end gap-1.5 text-[13px] text-(--text-subtle)">{saving ? <><Loader2 className="animate-spin" size={13} /> Saving</> : <><Check size={13} /> Changes save as you make them</>}</p>
      </div>
    </Card>
  );
}

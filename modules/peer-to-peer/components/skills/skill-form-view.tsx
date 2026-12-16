"use client";

import Link from "next/link";
import { useCallback } from "react";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { PageTitle, Panel } from "@/shared/ui/page-parts";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { type SkillCatalog, type SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { SkillForm } from "./skill-form";

function useFormData() {
  const loadCatalog = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const loadMine = useCallback(() => appFetch<SkillListing[]>("/api/me/skills"), []);
  const catalog = useApiData(loadCatalog, "/api/me/skills/catalog");
  const mine = useApiData(loadMine, "/api/me/skills");
  return { catalog: catalog.data, mine: mine.data ?? [], error: catalog.error || mine.error, ready: Boolean(catalog.data && mine.data) };
}

export function NewSkillView({ initialSkillId, initialWantId }: { initialSkillId?: string; initialWantId?: string }) {
  const { catalog, mine, error, ready } = useFormData();

  return (
    <>
      <PageTitle description="One post, both sides of the swap: the skill you teach, and what you want to learn back. It goes live straight away." eyebrow={<Link className="text-(--primary-text) hover:underline" href="/skills">My skills</Link>} title="Create a swap post" />
      {error && <ErrorNote message={error} />}
      {ready ? <SkillForm catalog={catalog} initialSkillId={initialSkillId} initialWantId={initialWantId} mine={mine} /> : <Panel><RowsSkeleton label="Loading" rows={6} /></Panel>}
    </>
  );
}

export function EditSkillView({ id }: { id: string }) {
  const load = useCallback(() => appFetch<SkillListing>(`/api/me/skills/${id}`), [id]);
  const { data, error, loading } = useApiData(load, `/api/me/skills/${id}`);
  const form = useFormData();

  return (
    <>
      <PageTitle description={data ? `${data.type === "teach" ? "Teaching" : "Request"}: ${data.skillName}` : "Update this post."} eyebrow={<Link className="text-(--primary-text) hover:underline" href={`/skills/${id}`}>Back to post</Link>} title="Edit post" />
      {(error || form.error) && <ErrorNote message={error || form.error} />}
      {(loading && !data) || !form.ready ? <Panel><RowsSkeleton label="Loading" rows={6} /></Panel> : null}
      {data && form.ready && <SkillForm catalog={form.catalog} key={data.id} listing={data} mine={form.mine} />}
    </>
  );
}

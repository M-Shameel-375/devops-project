import { NewSkillView } from "@/modules/peer-to-peer/components/skills/skill-form-view";

export const metadata = { title: "Create a swap post" };

/** ?skill= fills in what you teach, ?want= fills in what you'd like to learn. */
export default async function Page({ searchParams }: { searchParams: Promise<{ skill?: string; want?: string }> }) {
  const { skill, want } = await searchParams;

  return <NewSkillView initialSkillId={skill} initialWantId={want} />;
}

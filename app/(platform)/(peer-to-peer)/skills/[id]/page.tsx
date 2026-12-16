import { SkillDetailView } from "@/modules/peer-to-peer/components/skills/skill-detail-view";

export const metadata = { title: "Skill details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <SkillDetailView id={id} />;
}

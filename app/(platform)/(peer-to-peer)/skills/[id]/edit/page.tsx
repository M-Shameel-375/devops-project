import { EditSkillView } from "@/modules/peer-to-peer/components/skills/skill-form-view";

export const metadata = { title: "Edit skill" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <EditSkillView id={id} />;
}

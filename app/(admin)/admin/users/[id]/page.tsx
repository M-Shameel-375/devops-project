import { UserDetailView } from "@/modules/admin/components/views/user-detail-view";

export const metadata = { title: "User details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <UserDetailView userId={id} />;
}

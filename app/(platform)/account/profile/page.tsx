import { ProfileView } from "@/shared/account/account-views";
import { PortfolioEditor } from "@/shared/account/portfolio-editor";

export const metadata = { title: "Profile" };

export default function Page() {
  return (
    <>
      <ProfileView />
      <PortfolioEditor />
    </>
  );
}

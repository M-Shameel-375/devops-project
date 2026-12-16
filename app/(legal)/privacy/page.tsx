import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy | Skill-Verse" };

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>This page explains what Skill-Verse collects and how it is used.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name, email address and password, which is stored securely and never in plain text.</li>
        <li>Profile details you add, such as your photo, bio and skills.</li>
        <li>Records of your sign-ins and your activity on the platform.</li>
      </ul>

      <h2>How we use it</h2>
      <p>We use this information to run your account, connect you with other learners, keep the platform safe and send important account emails. We don&apos;t sell your data.</p>

      <h2>Who can see it</h2>
      <p>Other members can see your public profile. Your email address stays private. Administrators can view account details to manage and protect the platform.</p>

      <h2>Your choices</h2>
      <p>You can update your profile at any time. To delete your account, please contact the Skill-Verse team.</p>
    </>
  );
}

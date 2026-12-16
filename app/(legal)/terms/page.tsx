import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service | Skill-Verse" };

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p>By creating a Skill-Verse account, you agree to these terms.</p>

      <h2>Your account</h2>
      <p>You are responsible for keeping your password safe and for activity on your account. Your details must be accurate, and you may hold one account.</p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Treat other learners with respect.</li>
        <li>Don&apos;t harass, spam or mislead anyone.</li>
        <li>Don&apos;t upload content you don&apos;t have the right to share.</li>
        <li>Don&apos;t try to access accounts or data that aren&apos;t yours.</li>
      </ul>

      <h2>Suspension</h2>
      <p>Administrators may suspend accounts that break these terms. A suspended account can&apos;t sign in until it is reinstated.</p>

      <h2>Changes</h2>
      <p>We may update these terms as Skill-Verse grows. Continuing to use the platform means you accept the updated terms.</p>
    </>
  );
}

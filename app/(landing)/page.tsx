import { BackgroundField } from "./_components/background-field";
import { FaqSection } from "./_components/faq-section";
import { Hero } from "./_components/hero";
import { JoinSection } from "./_components/join-section";
import { JourneySection } from "./_components/journey-section";
import { LandingFooter } from "./_components/landing-footer";
import { LandingNav } from "./_components/landing-nav";
import { LandingProvider } from "./_components/landing-provider";
import { ModulesSection } from "./_components/modules-section";
import { Preloader } from "./_components/preloader";

export default function Home() {
  return (
    <LandingProvider>
      <Preloader />
      <div className="relative isolate min-h-svh text-(--text)">
        <BackgroundField />
        <LandingNav />
        <main>
          <Hero />
          <ModulesSection />
          <JourneySection />
          <FaqSection />
          <JoinSection />
        </main>
        <LandingFooter />
      </div>
    </LandingProvider>
  );
}

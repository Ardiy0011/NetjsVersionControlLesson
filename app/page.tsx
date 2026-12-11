import { ContactSection } from "@/components/landing/contact-section";
import { EcosystemSection } from "@/components/landing/ecosystem-section";
import { FaqSection } from "@/components/landing/faq-section";
import { HeroSection } from "@/components/landing/hero-section";
import { Navbar } from "@/components/landing/navbar";
import { PartnerMarquee } from "@/components/landing/partner-marquee";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { WhySibaSection } from "@/components/landing/why-siba-section";
import { fetchLandingApps, fetchLandingFaqs } from "@/lib/landing";

/**
 * Content is fetched here, in the server component, rather than in the sections
 * themselves: the landing page is public, so it must not go through /api/proxy
 * (which attaches the session token), and rendering the copy server-side keeps it
 * in the HTML for search engines.
 *
 * Regenerated every 5 minutes, so an admin's edit reaches visitors without a deploy.
 */
export const revalidate = 300;

export default async function LandingPage() {
  // Six best-rated questions, ranked by visitor votes. No voter key is passed:
  // reading the cookie here would make this page dynamic and lose the ISR cache,
  // so the vote widgets hydrate the visitor's own verdicts after mount instead.
  const [landingApps, landingFaqs] = await Promise.all([
    fetchLandingApps(),
    fetchLandingFaqs({ sort: "helpful", top: 6 }),
  ]);

  // Both sections render what the subscription service returns and nothing else —
  // no bundled copy behind either. When a call returns nothing the section removes
  // itself rather than showing content the backend no longer lists.
  const apps = landingApps ?? [];
  const questions = landingFaqs ?? [];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-landing-mist">
      <Navbar />
      <HeroSection />
      <PartnerMarquee />
      <EcosystemSection apps={apps} />
      <WhySibaSection />
      <FaqSection faqs={questions} />
      <TestimonialsSection />
      <ContactSection />
    </div>
  );
}

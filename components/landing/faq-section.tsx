"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useScrollReveal, reveal } from "@/hooks/use-scroll-reveal";
import type { LandingFaq } from "@/lib/landing";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { asset } from "@/services/service";
import { AskTooltip } from "./ask-tooltip";
import { FaqFeedback } from "./faq-feedback";
import { FaqVotesProvider } from "./faq-votes";

/* Questions come from the backend and only from the backend (see lib/landing.ts).
   There is no bundled fallback: with nothing published, the section renders nothing
   rather than answering questions the Faq table no longer contains.

   This is the shortlist — the six best-rated answers, chosen by visitor votes rather
   than by an editor. The full set lives at /faq, where it can be searched. */
export function FaqSection({ faqs }: { faqs: LandingFaq[] }) {
  const ref = useScrollReveal<HTMLElement>();

  // Hooks first — an early return above useScrollReveal would break the rules of hooks.
  if (faqs.length === 0) return null;

  return (
    // ---- FAQ — every question a visitor asks before signing up. ----
    <section
      id="faq"
      ref={ref}
      className={`bg-landing-mist px-4 py-16 sm:px-6 md:px-8 md:py-8 ${reveal}`}
    >
      <div className="mx-auto grid max-w-7xl items-start gap-12 md:grid-cols-[2fr_3fr] md:gap-20">
        <div className="md:sticky md:top-32">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-landing-line bg-white px-4 py-1.5 shadow-sm">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-landing-blue/10 text-landing-blue">
              <Plus className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-xs font-bold tracking-wide text-landing-ink">FAQ</span>
          </div>
          <h2 className="font-display mb-5 text-3xl leading-tight font-bold tracking-tight text-landing-ink md:text-4xl">
            Frequently asked questions
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-landing-muted">
            Explore our frequently asked questions to learn more about Siba Apps&apos; features,
            security, integration capabilities and more. Still curious?{" "}
            <Link href="/help-center" className="font-medium text-landing-blue hover:underline">
              Visit the Help Center
            </Link>
            .
          </p>

          {/* Ask-a-question prompt — bare elements (no bordering card), the question.svg
              icon on its own, a heading, then the Ask tooltip trigger. */}
          <div className="mt-5 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- local vector icon */}
            <img src={asset("/question.svg")} alt="" className="mx-auto mb-5 h-32 w-32" />
            <h3 className="font-display mb-2 text-xl font-bold text-landing-ink">
              Any Question?
            </h3>
            <p className="text-sm leading-relaxed text-landing-muted">
              You can ask anything you want to know — our team replies fast.
            </p>
          </div>

          <AskTooltip />
        </div>

        {/* One shared fetch tells every widget below which answers this visitor has
            already rated — the page itself is cached, so it can't know on its own. */}
        <FaqVotesProvider>
          <Accordion
            type="single"
            collapsible
            // Optional chaining matters: an unseeded backend returns no questions,
            // and indexing an empty array here used to crash the whole page.
            defaultValue={faqs[0]?.id}
            className="flex flex-col gap-3"
          >
            {faqs.map((faq) => (
              <AccordionItem
                key={faq.id}
                value={faq.id}
                className="overflow-hidden rounded-2xl border border-landing-line bg-landing-mist px-5 transition-all duration-300 data-[state=open]:border-landing-blue/30 data-[state=open]:bg-white data-[state=open]:shadow-[0_12px_28px_-16px_rgba(13,153,240,0.4)]"
              >
                <AccordionTrigger className="group items-center py-4 text-left text-sm font-semibold text-landing-ink hover:no-underline sm:text-base [&>svg]:hidden">
                  <span className="flex-1">{faq.question}</span>
                  <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-landing-line bg-white transition-colors duration-300 group-data-[state=open]:border-landing-blue group-data-[state=open]:bg-landing-blue">
                    <span className="absolute h-[2px] w-3 rounded-full bg-landing-ink transition-colors duration-300 group-data-[state=open]:bg-white" />
                    <span className="absolute h-3 w-[2px] rounded-full bg-landing-ink transition-transform duration-300 group-data-[state=open]:scale-y-0 group-data-[state=open]:bg-white" />
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-[15px] leading-relaxed text-landing-muted">
                  {/* Answers are plain text — the backend stores no markup, so nothing
                      an admin types can inject into this page. A question that needs a
                      hyperlink carries it as a separate label/href pair. */}
                  {faq.answer}
                  {faq.linkLabel && faq.linkUrl ? (
                    <>
                      {" "}
                      <Link
                        href={faq.linkUrl}
                        className="font-medium text-landing-blue hover:underline"
                      >
                        {faq.linkLabel}
                      </Link>
                    </>
                  ) : null}

                  <FaqFeedback
                    slug={faq.id}
                    helpfulCount={faq.helpfulCount}
                    notHelpfulCount={faq.notHelpfulCount}
                    myRating={faq.myRating}
                    className="mt-5"
                  />
                </AccordionContent>
              </AccordionItem>
            ))}

            {/* Only six questions make it into this section. Everything else — plus
                search and the category filter — is on the dedicated page. */}
            <Link
              href="/faq"
              className="group mt-2 inline-flex items-center justify-center gap-2 self-start rounded-full border border-landing-line bg-white px-5 py-2.5 text-sm font-semibold text-landing-ink transition-colors duration-200 hover:border-landing-blue hover:text-landing-blue"
            >
              View more questions
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </Accordion>
        </FaqVotesProvider>
      </div>
    </section>
  );
}

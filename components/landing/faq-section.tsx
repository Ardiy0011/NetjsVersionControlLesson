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
      className={`relative isolate border-t border-white/[0.06] bg-[radial-gradient(ellipse_at_18%_0%,rgba(13,153,240,0.12),transparent_38%),linear-gradient(180deg,#08172c_0%,#050e1e_100%)] px-4 py-16 sm:px-6 md:px-8 md:py-24 ${reveal}`}
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="mb-10 max-w-3xl md:mb-14">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-landing-blue/15 text-sky-300">
              <Plus className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-xs font-bold tracking-[0.14em] text-sky-200">FAQ</span>
          </div>
          <h2 className="font-display mb-5 text-3xl leading-tight font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
            Frequently asked questions
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Explore our frequently asked questions to learn more about Siba Apps&apos; features,
            security, integration capabilities and more. Still curious?{" "}
            <Link
              href="/help-center"
              className="font-semibold text-sky-300 decoration-sky-300/40 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              Visit the Help Center
            </Link>
            .
          </p>
        </div>

        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)] md:gap-7 lg:gap-8">
          <aside className="order-2 rounded-3xl border border-white/10 bg-gradient-to-br from-[#0d1d35] to-[#091629] p-6 text-center shadow-[0_24px_70px_-42px_rgba(0,0,0,0.9)] sm:p-8 md:order-1">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
              {/* eslint-disable-next-line @next/next/no-img-element -- local vector icon */}
              <img src={asset("/question.svg")} alt="" className="h-12 w-12" />
            </div>
            <h3 className="font-display mb-2 text-xl font-bold text-white">Any Question?</h3>
            <p className="mx-auto max-w-xs text-sm leading-6 text-slate-300">
              You can ask anything you want to know — our team replies fast.
            </p>
            <AskTooltip />
          </aside>

          {/* One shared fetch tells every widget below which answers this visitor has
              already rated — the page itself is cached, so it can't know on its own. */}
          <div className="order-1 rounded-3xl border border-white/10 bg-[#071426]/75 p-3 shadow-[0_28px_80px_-48px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-4 md:order-2">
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
                    className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1b30]/90 px-4 transition-all duration-300 data-[state=open]:border-sky-400/30 data-[state=open]:bg-[#10223a] data-[state=open]:shadow-[0_16px_38px_-24px_rgba(13,153,240,0.36)] sm:px-5"
                  >
                    <AccordionTrigger className="group items-center rounded-lg py-5 text-left text-sm font-semibold leading-6 text-slate-100 transition-colors hover:text-white hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1b30] sm:text-base [&>svg]:hidden">
                      <span className="flex-1 pr-4">{faq.question}</span>
                      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] transition-colors duration-300 group-data-[state=open]:border-sky-400/40 group-data-[state=open]:bg-sky-500/15">
                        <span className="absolute h-[2px] w-3 rounded-full bg-sky-200 transition-colors duration-300 group-data-[state=open]:bg-sky-100" />
                        <span className="absolute h-3 w-[2px] rounded-full bg-sky-200 transition-transform duration-300 group-data-[state=open]:scale-y-0 group-data-[state=open]:bg-sky-100" />
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-5 text-sm leading-7 text-slate-300 sm:text-[15px]">
                      {/* Answers are plain text — the backend stores no markup, so nothing
                          an admin types can inject into this page. A question that needs a
                          hyperlink carries it as a separate label/href pair. */}
                      {faq.answer}
                      {faq.linkLabel && faq.linkUrl ? (
                        <>
                          {" "}
                          <Link
                            href={faq.linkUrl}
                            className="font-semibold text-sky-300 decoration-sky-300/40 underline-offset-4 transition-colors hover:text-white hover:underline"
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
                  className="group mt-2 inline-flex items-center justify-center gap-2 self-start rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors duration-200 hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-white"
                >
                  View more questions
                  <ArrowRight className="h-4 w-4 text-sky-300 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Accordion>
            </FaqVotesProvider>
          </div>
        </div>
      </div>
    </section>
  );
}

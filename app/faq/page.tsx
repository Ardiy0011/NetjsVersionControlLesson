import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { FaqBrowser } from "@/components/landing/faq-browser";
import { peekVoterKey } from "@/lib/faq-voter";
import { fetchFaqPage } from "@/lib/landing";

export const metadata: Metadata = {
  title: "FAQ — Siba Apps",
  description:
    "Search every question we're asked about Siba Apps — pricing, security, integrations and more.",
};

/**
 * The full FAQ, reached from the landing page's "View more questions".
 *
 * Dynamic rather than statically revalidated, unlike the landing page: the first
 * page is rendered with the visitor's own votes already resolved, which means
 * reading their cookie, which rules out the ISR cache. That's the right trade here —
 * this page is a destination people arrive at with a question, not the front door
 * every crawler and first-time visitor hits.
 */
export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const page = await fetchFaqPage({
    pageSize: 10,
    sort: "helpful",
    // Existing voters only. Someone who has never voted gets no key here, so simply
    // reading the FAQ never tags them.
    voterKey: await peekVoterKey(),
  });

  // Same contract as the landing sections: the backend is the only source, and an
  // unreachable one degrades to an empty browser rather than a 500.
  const initialPage = page ?? {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
    categories: [],
  };

  return (
    <div className="min-h-screen bg-landing-mist">
      <header className="sticky top-0 z-10 w-full border-b border-landing-line bg-landing-mist/90 px-4 py-4 backdrop-blur sm:px-6 md:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="font-display text-base font-semibold tracking-tight text-landing-ink">
              Siba<span className="text-landing-blue">Apps</span>
            </span>
          </Link>
          <Link
            href="/#faq"
            className="flex items-center gap-1.5 text-sm text-landing-muted transition-colors duration-200 hover:text-landing-blue"
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
        </div>
      </header>

      <main className="px-4 py-12 sm:px-6 md:px-8 md:py-16">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-landing-line bg-white px-4 py-1.5 shadow-sm">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-landing-blue/10 text-landing-blue">
              <Plus className="h-3 w-3" strokeWidth={3} />
            </span>
            <span className="text-xs font-bold tracking-wide text-landing-ink">FAQ</span>
          </div>
          <h1 className="font-display mb-4 text-3xl leading-tight font-bold tracking-tight text-landing-ink md:text-4xl">
            How can we help?
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-landing-muted">
            Search everything we&apos;re asked about Siba Apps. Tell us whether an answer
            helped — the ones that do rise to the top, and the ones that don&apos;t get
            rewritten. Still stuck?{" "}
            <Link href="/help-center" className="font-medium text-landing-blue hover:underline">
              Visit the Help Center
            </Link>
            .
          </p>
        </div>

        <FaqBrowser initialPage={initialPage} />
      </main>
    </div>
  );
}

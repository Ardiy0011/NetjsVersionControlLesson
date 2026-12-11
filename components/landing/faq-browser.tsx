"use client";

import type { FaqRating, LandingFaq, LandingFaqPage } from "@/lib/landing";
import { ChevronLeft, ChevronRight, Loader2, Search, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ROUTES } from "@/services/service";
import { FaqFeedback } from "./faq-feedback";
import { FaqVotesProvider } from "./faq-votes";

/**
 * The searchable FAQ list at /faq.
 *
 * The first page arrives rendered from the server (so the questions are in the HTML
 * for search engines and for anyone who never types anything); everything after that
 * — search, category, paging — is fetched from /api/faq/search.
 *
 * Search is server-side rather than a filter over a preloaded array: the published
 * set has no ceiling, and shipping all of it to every visitor to grep in the browser
 * stops being cheap the moment the FAQ actually grows.
 */

/** Wait after the last keystroke before searching. Long enough to not fire per letter. */
const DEBOUNCE_MS = 300;

export function FaqBrowser({ initialPage }: { initialPage: LandingFaqPage }) {
  const [data, setData] = useState(initialPage);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  // Categories come from the server's full published set and don't change as the
  // visitor filters, so hold the first ones rather than the current response's.
  const [categories] = useState(initialPage.categories);

  // Only the newest request may write state — a slow "pass" must not land on top of
  // a later "password" and show the wrong results.
  const requestId = useRef(0);

  const load = useCallback(async (nextSearch: string, nextCategory: string | null, page: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setFailed(false);

    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (nextSearch) params.set("search", nextSearch);
      if (nextCategory) params.set("category", nextCategory);

      const res = await fetch(`${ROUTES.faqSearch}?${params}`);
      const json = await res.json().catch(() => null);

      if (id !== requestId.current) return;

      if (!res.ok || !json?.success) {
        setFailed(true);
        return;
      }

      setData({
        items: json.items as LandingFaq[],
        totalCount: json.totalCount,
        page: json.page,
        pageSize: json.pageSize,
        totalPages: json.totalPages,
        categories: json.categories,
      });
    } catch {
      if (id === requestId.current) setFailed(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // Debounced search. Category changes and paging go through their own handlers so
  // they respond immediately — only typing needs the delay.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const timer = setTimeout(() => load(search, category, 1), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, category, load]);

  function goToPage(page: number) {
    load(search, category, page);
    // Paging keeps the visitor at the top of the list rather than wherever the last
    // page's scroll left them.
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const { items, totalCount, page, totalPages } = data;

  return (
    // This page is dynamic, so its server render already carried the visitor's
    // verdicts — seed them and skip the extra fetch the landing page needs.
    <FaqVotesProvider initial={seedVotes(initialPage.items)}>
      <div className="mx-auto max-w-3xl">
        {/* ---- Search ---- */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-landing-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions and answers…"
            aria-label="Search the FAQ"
            className="w-full rounded-full border border-landing-line bg-white py-3 pr-11 pl-11 text-sm text-landing-ink placeholder:text-landing-muted transition-colors duration-200 focus:border-landing-blue focus:outline-none"
          />
          {loading ? (
            <Loader2 className="absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 animate-spin text-landing-blue" />
          ) : search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-4 -translate-y-1/2 text-landing-muted transition-colors duration-200 hover:text-landing-ink"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* ---- Category filter ---- */}
        {categories.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <CategoryChip
              label="All"
              active={category === null}
              onClick={() => setCategory(null)}
            />
            {categories.map((c) => (
              <CategoryChip
                key={c}
                label={c}
                active={category === c}
                onClick={() => setCategory(category === c ? null : c)}
              />
            ))}
          </div>
        ) : null}

        {/* ---- Results ---- */}
        <p className="mt-6 text-xs text-landing-muted" aria-live="polite">
          {failed
            ? "We couldn't load the questions just now."
            : totalCount === 0
              ? "No questions matched."
              : `${totalCount} question${totalCount === 1 ? "" : "s"}`}
        </p>

        {totalCount === 0 && !failed ? (
          <EmptyState search={search} />
        ) : (
          <div className={`mt-4 flex flex-col gap-4 ${loading ? "opacity-60" : ""}`}>
            {items.map((faq) => (
              <FaqCard key={faq.id} faq={faq} />
            ))}
          </div>
        )}

        {/* ---- Pager ---- */}
        {totalPages > 1 ? (
          <nav className="mt-8 flex items-center justify-center gap-2" aria-label="FAQ pages">
            <PagerButton
              label="Previous page"
              disabled={page <= 1 || loading}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </PagerButton>

            <span className="px-3 text-sm text-landing-muted tabular-nums">
              Page {page} of {totalPages}
            </span>

            <PagerButton
              label="Next page"
              disabled={page >= totalPages || loading}
              onClick={() => goToPage(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </PagerButton>
          </nav>
        ) : null}
      </div>
    </FaqVotesProvider>
  );
}

/** The verdicts the server already resolved, as the slug → rating map the provider
    expects. Questions the visitor hasn't rated are simply absent. */
function seedVotes(items: LandingFaq[]): Record<string, FaqRating> {
  const seed: Record<string, FaqRating> = {};
  for (const faq of items) if (faq.myRating) seed[faq.id] = faq.myRating;
  return seed;
}

/** One question, its answer, and the vote control — always expanded, unlike the
    landing accordion: someone who searched wants to read the answer, not open it. */
function FaqCard({ faq }: { faq: LandingFaq }) {
  return (
    <article className="rounded-2xl border border-landing-line bg-white p-6 shadow-[0_1px_2px_rgba(16,35,63,0.04)]">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-display text-base font-bold text-landing-ink sm:text-lg">
          {faq.question}
        </h2>
        {faq.category ? (
          <span className="shrink-0 rounded-full bg-landing-mist px-2.5 py-1 text-[11px] font-semibold text-landing-muted">
            {faq.category}
          </span>
        ) : null}
      </div>

      <div className="text-[15px] leading-relaxed text-landing-muted">
        {/* Plain text, same as the landing accordion — the backend stores no markup. */}
        {faq.answer}
        {faq.linkLabel && faq.linkUrl ? (
          <>
            {" "}
            <Link href={faq.linkUrl} className="font-medium text-landing-blue hover:underline">
              {faq.linkLabel}
            </Link>
          </>
        ) : null}
      </div>

      <FaqFeedback
        slug={faq.id}
        helpfulCount={faq.helpfulCount}
        notHelpfulCount={faq.notHelpfulCount}
        myRating={faq.myRating}
        className="mt-5"
      />
    </article>
  );
}

function EmptyState({ search }: { search: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-dashed border-landing-line bg-white px-6 py-12 text-center">
      <p className="text-sm font-semibold text-landing-ink">
        {search ? `Nothing matched "${search}"` : "No questions published yet"}
      </p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-landing-muted">
        Try a different word, or{" "}
        <Link href="/#contact" className="font-medium text-landing-blue hover:underline">
          send us the question
        </Link>{" "}
        — if enough people ask it, it ends up here.
      </p>
    </div>
  );
}

function CategoryChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
        active
          ? "border-landing-blue bg-landing-blue text-white"
          : "border-landing-line bg-white text-landing-muted hover:border-landing-blue hover:text-landing-blue"
      }`}
    >
      {label}
    </button>
  );
}

function PagerButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-landing-line bg-white text-landing-ink transition-colors duration-200 hover:border-landing-blue hover:text-landing-blue disabled:cursor-default disabled:opacity-40 disabled:hover:border-landing-line disabled:hover:text-landing-ink"
    >
      {children}
    </button>
  );
}

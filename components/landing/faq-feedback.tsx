"use client";

import type { FaqRating } from "@/lib/landing";
import { Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { ROUTES } from "@/services/service";
import { useMyFaqVote } from "./faq-votes";

/**
 * "Was this helpful?" — the vote control under every FAQ answer.
 *
 * A vote is final. The buttons lock as soon as one lands and stay locked on every
 * later visit (the server sends back the visitor's own verdict with the question),
 * because only an administrator can reset a rating. Locking is a courtesy, not the
 * rule: the real one-vote-per-person constraint is a unique index in the database,
 * so nothing typed into a console gets a second vote either.
 *
 * Counts update from the vote response rather than being incremented locally — two
 * tabs, or a stale server render, would otherwise drift apart.
 */
export function FaqFeedback({
  slug,
  helpfulCount,
  notHelpfulCount,
  myRating,
  className = "",
}: {
  slug: string;
  helpfulCount: number;
  notHelpfulCount: number;
  myRating?: FaqRating | null;
  className?: string;
}) {
  const [counts, setCounts] = useState({ helpful: helpfulCount, notHelpful: notHelpfulCount });
  const [rating, setRating] = useState<FaqRating | null>(myRating ?? null);
  const [pending, setPending] = useState<FaqRating | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Three sources, in order of freshness: this session's vote, whatever the server
  // render already knew, and the map the provider fetches for cached pages. They
  // agree or the newest wins; none of them is what actually enforces the rule.
  const hydrated = useMyFaqVote(slug);
  const settled = rating ?? myRating ?? hydrated ?? null;

  const locked = settled !== null;

  async function vote(next: FaqRating) {
    if (locked || pending) return;

    setPending(next);
    setError(null);

    try {
      const res = await fetch(ROUTES.faqVote, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, rating: next }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setError(json?.message ?? "We couldn't record your feedback. Please try again.");
        return;
      }

      // The server is authoritative on both the tally and the verdict — a repeat
      // vote comes back with whatever was already on record, not with `next`.
      setCounts({ helpful: json.helpfulCount, notHelpful: json.notHelpfulCount });
      setRating(json.myRating ?? next);
    } catch {
      setError("We couldn't reach our servers. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className={`border-t border-white/10 pt-4 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="text-xs font-semibold text-slate-300">
          {locked ? "Thanks for the feedback" : "Was this helpful?"}
        </span>

        <div className="flex items-center gap-2">
          <VoteButton
            label="Yes"
            icon={ThumbsUp}
            count={counts.helpful}
            selected={settled === "helpful"}
            tone="positive"
            locked={locked}
            busy={pending === "helpful"}
            onClick={() => vote("helpful")}
          />
          <VoteButton
            label="No"
            icon={ThumbsDown}
            count={counts.notHelpful}
            selected={settled === "not_helpful"}
            tone="negative"
            locked={locked}
            busy={pending === "not_helpful"}
            onClick={() => vote("not_helpful")}
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function VoteButton({
  label,
  icon: Icon,
  count,
  selected,
  tone,
  locked,
  busy,
  onClick,
}: {
  label: string;
  icon: typeof ThumbsUp;
  count: number;
  selected: boolean;
  tone: "positive" | "negative";
  locked: boolean;
  busy: boolean;
  onClick: () => void;
}) {
  // Once locked, the chosen side keeps its colour and the other greys out — the
  // visitor can still read both tallies, they just can't change their answer.
  const selectedTone =
    tone === "positive"
      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
      : "border-rose-400/30 bg-rose-500/10 text-rose-200";

  const state = selected
    ? selectedTone
    : locked
      ? "border-white/10 bg-white/[0.03] text-slate-500 opacity-60"
      : "border-white/10 bg-white/[0.04] text-slate-300 hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked || busy}
      aria-pressed={selected}
      aria-label={`${label} — ${count} ${count === 1 ? "vote" : "votes"}`}
      title={locked && !selected ? "You've already rated this answer" : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-200 disabled:cursor-default ${state}`}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
      )}
      <span>{label}</span>
      <span className="tabular-nums opacity-70">{count}</span>
    </button>
  );
}

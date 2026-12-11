"use client";

import type { FaqRating } from "@/lib/landing";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ROUTES } from "@/services/service";

/**
 * The visitor's own FAQ verdicts, fetched once for the whole page.
 *
 * Every vote widget needs to know whether this person already rated its question,
 * but the answer depends on an httpOnly cookie the statically-rendered page can't
 * read. One shared fetch after mount covers the entire accordion — six widgets each
 * asking for themselves would be six requests for one map.
 *
 * A page whose server render already carried the verdicts (the /faq browser, which
 * is dynamic anyway) can seed `initial` and skip the round trip.
 */

type VoteMap = Record<string, FaqRating>;

const FaqVotesContext = createContext<VoteMap | null>(null);

export function FaqVotesProvider({
  children,
  initial,
}: {
  children: ReactNode;
  /** Verdicts already known from the server render, keyed by slug. */
  initial?: VoteMap;
}) {
  const [votes, setVotes] = useState<VoteMap>(initial ?? {});

  useEffect(() => {
    // Nothing to fetch when the server already told us — that path knows the cookie.
    if (initial) return;

    let cancelled = false;

    fetch(ROUTES.faqMyVotes)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled || !json?.success || !json.votes) return;
        setVotes(json.votes as VoteMap);
      })
      // A failure here is not worth surfacing: the buttons stay enabled and the
      // backend rejects the duplicate vote with a message of its own.
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [initial]);

  return <FaqVotesContext.Provider value={votes}>{children}</FaqVotesContext.Provider>;
}

/** This visitor's verdict on one question, or null if they haven't rated it. */
export function useMyFaqVote(slug: string): FaqRating | null {
  const votes = useContext(FaqVotesContext);
  return votes?.[slug] ?? null;
}

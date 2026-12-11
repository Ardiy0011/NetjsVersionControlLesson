"use client";

import { useEffect, useRef } from "react";

/* Shared scroll-reveal recipe — sections start faded and settle in when 15% visible.

   The styles live in globals.css under `.reveal-section` rather than in utility
   classes here, because the faded start state has to be scoped to `.js` (see the
   bootstrap script in app/layout.tsx). Hiding by default would tie the copy's
   visibility to hydration, which is what left the page blank on refresh while the
   bundle loaded. Reduced-motion visitors get the settled state, so content never
   depends on the animation running. */
export const reveal = "reveal-section";

/* Returns a ref to attach to a section. Once the element is ~15% visible, `animate-in`
   is added (which pairs with the `reveal` classes above) and the observer disconnects —
   the reveal plays once and never re-triggers on scroll-back. */
export function useScrollReveal<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("animate-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

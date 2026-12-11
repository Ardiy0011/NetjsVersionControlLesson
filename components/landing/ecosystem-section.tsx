"use client";

import { Button } from "@/components/ui/button";
import { useScrollReveal, reveal } from "@/hooks/use-scroll-reveal";
import type { LandingApp } from "@/lib/landing";
import { ChevronLeft, ChevronRight, Info, LayoutGrid } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppDetailDialog } from "./app-detail-dialog";
import { getLandingIcon } from "./landing-icons";
import { accentStyleForIndex } from "./landing-accents";
import { asset } from "@/services/service";

/* Card accents come from the shared house palette in ./landing-accents and are
   cycled by position — purple, navy, blue, repeating. Apps no longer carry their
   own colours; see that file for why. */

/* How long the featured card holds before the carousel advances. The countdown
   ring reads its duration from this same constant, so the ring can never finish
   early or late relative to the switch it's predicting. */
const ROTATE_MS = 4000;

/* Apps come from the backend and only from the backend (see lib/landing.ts). There
   is no bundled fallback: if the catalog returns nothing, the section renders
   nothing rather than advertising apps the backend doesn't list. */
export function EcosystemSection({ apps }: { apps: LandingApp[] }) {
  const ref = useScrollReveal<HTMLElement>();

  /* App carousel — `active` is the featured card; the rest fan out behind it.
     `paused` freezes the auto-rotation while a visitor is interacting (hover/focus). */
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  /* The app whose details are open, if any. Holding the app rather than a boolean
     keeps the dialog mounted with its content while it animates closed. */
  const [detailApp, setDetailApp] = useState<LandingApp | null>(null);

  /* Whether the visitor has asked for reduced motion. Held in state rather than
     read inline so the countdown ring can be left out entirely for those visitors
     — a ring that never fills would be a broken-looking promise. Starts false so
     the server and first client render agree. */
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);

    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  /* Step the carousel, wrapping in both directions. */
  const rotate = (direction: number) =>
    setActive((i) => (i + direction + apps.length) % apps.length);

  /* Is the carousel currently counting down to its next move? Drives both the
     timer below and whether the ring is drawn, so the two can't disagree. */
  const autoAdvancing = !paused && !detailApp && !reducedMotion && apps.length > 1;

  /* Auto-advance, paused on hover/focus, while the details dialog is open, and for
     reduced-motion visitors.

     `active` is a dependency so that stepping the carousel by hand — an arrow, a
     dot, clicking a background card — restarts the clock instead of letting the
     visitor's card be whisked away by whatever was left of the previous tick. The
     countdown ring restarts at the same moment, so the two stay in lockstep. */
  useEffect(() => {
    if (!autoAdvancing) return;
    const id = window.setTimeout(() => setActive((i) => (i + 1) % apps.length), ROTATE_MS);
    return () => window.clearTimeout(id);
  }, [autoAdvancing, active, apps.length]);

  /* An admin can unpublish an app while a visitor has the page open on a later
     revalidate; keep the index inside the array either way. */
  useEffect(() => {
    if (active >= apps.length) setActive(0);
  }, [active, apps.length]);

  if (apps.length === 0) return null;

  return (
    // ---- Ecosystem — a layered carousel of app cards over the without-graph backdrop. ----
    <section
      id="products"
      ref={ref}
      className={`relative isolate overflow-hidden bg-landing-mist px-4 py-16 sm:px-6 md:px-8 md:py-8 ${reveal}`}
    >
      {/* Section background image, with a mist scrim so the cards stay legible. */}
      <Image
        src={asset("/without-graph.png")}
        alt=""
        aria-hidden
        fill
        sizes="100vw"
        className="pointer-events-none absolute inset-0 -z-10 object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-landing-mist/70" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mx-auto mb-4 max-w-3xl text-center">
          <div className="mb-3 text-xs font-bold tracking-[0.18em] text-landing-blue">
            The Siba Ecosystem
          </div>
          <h2 className="font-display text-3xl leading-tight font-bold tracking-tight text-landing-ink md:text-4xl">
            Everything your business needs{" "}
            <span className="text-landing-blue">in one place.</span>
          </h2>
        </div>

        {/* Carousel stage — perspective wrapper so the fanned cards get a subtle 3D tilt. */}
        <div
          className="relative mx-auto flex h-[540px] max-w-6xl items-center justify-center sm:h-[560px]"
          style={{ perspective: "1800px" }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          aria-roledescription="carousel"
          aria-label="Siba apps"
        >
          {apps.map((app, i) => {
            const n = apps.length;
            let d = i - active;
            if (d > n / 2) d -= n;
            if (d < -n / 2) d += n;
            const isActive = d === 0;
            const depth = Math.abs(d);
            const accent = accentStyleForIndex(i);
            const Icon = getLandingIcon(app.iconKey);

            return (
              <article
                key={app.id}
                aria-hidden={!isActive}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}`}
                onClick={() => !isActive && setActive(i)}
                style={{
                  transform: `translate(-50%, -50%) translateX(${d * 56}%) scale(${1 - depth * 0.12}) rotateY(${d * -9}deg)`,
                  opacity: depth > 2 ? 0 : isActive ? 1 : depth === 1 ? 0.9 : 0.7,
                  filter: isActive ? "none" : `blur(${depth === 1 ? 0.5 : 1.5}px)`,
                  zIndex: 30 - depth * 10,
                  pointerEvents: depth > 2 ? "none" : "auto",
                }}
                className={`absolute top-1/2 left-1/2 w-[280px] overflow-hidden rounded-[1.75rem] bg-white shadow-[0_40px_80px_-30px_rgba(4,14,30,0.45)] transition-all duration-700 ease-out will-change-transform sm:w-[340px] ${
                  isActive ? "cursor-default" : "cursor-pointer"
                }`}
              >
                {/* Card header — icon tile + app name / label, and (on the featured
                    card only) the button that opens this app's details. */}
                <div className="flex items-center gap-3 px-5 pt-5">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                    style={accent}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-landing-ink">{app.title}</div>
                    <div className="truncate text-xs text-landing-muted">Siba Ecosystem</div>
                  </div>
                  {isActive ? (
                    <button
                      type="button"
                      // Without this the click also lands on the card, which
                      // re-centres the carousel behind the opening dialog.
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailApp(app);
                      }}
                      aria-label={`About ${app.title}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-landing-line text-landing-muted transition-colors duration-200 hover:border-landing-blue hover:bg-landing-blue hover:text-white focus-visible:ring-2 focus-visible:ring-landing-blue focus-visible:outline-none"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>

                {/* Image — the app's card art when an admin has uploaded one,
                    otherwise the slate placeholder with icon + number watermark. */}
                <div className="relative mx-5 mt-4 aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-[#64748b] to-[#334155]">
                  {app.cardImageUrl ? (
                    <Image
                      src={app.cardImageUrl}
                      alt={`${app.title} in Siba Apps`}
                      fill
                      sizes="(max-width: 640px) 280px, 340px"
                      className="object-cover"
                    />
                  ) : (
                    <>
                      <span className="font-display absolute inset-0 flex items-center justify-center text-6xl font-black text-white/20 select-none">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <Icon
                        aria-hidden
                        className="absolute -bottom-4 left-1/2 h-36 w-36 -translate-x-1/2 text-white/15"
                        strokeWidth={1.25}
                      />
                    </>
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
                </div>

                {/* Detail panel — the app's accent gradient. */}
                <div className="relative mt-4 overflow-hidden px-6 py-6" style={accent}>
                  <Icon
                    aria-hidden
                    className="pointer-events-none absolute -right-3 -bottom-3 h-24 w-24 text-white/10"
                    strokeWidth={1.5}
                  />
                  <h3 className="relative mb-2 text-center text-lg font-bold text-white">
                    {app.title}
                  </h3>
                  <p className="relative text-center text-[13px] leading-relaxed text-white/95 sm:text-sm">
                    {app.tagline}
                  </p>
                </div>

                {/* Progress bar — runs along the bottom edge of the featured card and
                    fills over one interval. When it reaches the end, the carousel
                    moves on, so the switch is telegraphed rather than abrupt.
                    Left out for reduced-motion visitors, for whom the carousel
                    doesn't auto-advance and so there is nothing to count down to. */}
                {isActive && !reducedMotion ? (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-black/15">
                    <div
                      key={active}
                      className="animate-card-progress h-full w-full origin-left bg-white/90"
                      style={{
                        animationDuration: `${ROTATE_MS}ms`,
                        animationPlayState: autoAdvancing ? "running" : "paused",
                      }}
                    />
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>

        {/* Controls — prev / next arrows flank a row of progress dots. */}
        <div className="mt-6 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => rotate(-1)}
            aria-label="Previous app"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-landing-line bg-white text-landing-ink shadow-sm transition-all duration-300 hover:scale-110 hover:bg-landing-blue hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2.5">
            {apps.map((app, i) => (
              <button
                key={app.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Go to ${app.title}`}
                aria-current={i === active}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  i === active ? "w-7 bg-landing-blue" : "w-2.5 bg-landing-line hover:bg-landing-blue/50"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => rotate(1)}
            aria-label="Next app"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-landing-line bg-white text-landing-ink shadow-sm transition-all duration-300 hover:scale-110 hover:bg-landing-blue hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-10 text-center">
          <Button
            asChild
            className="h-11 rounded-lg border-0 bg-landing-blue px-6 text-sm font-semibold text-white hover:bg-landing-blue-dark"
          >
            <Link href="/login">
              More Apps
              <LayoutGrid className="ml-1.5 h-4 w-4 " />
            </Link>
          </Button>
        </div>
      </div>

      <AppDetailDialog
        app={detailApp}
        /* Same position the card used, so the dialog opens in the card's colour.
           Matched on id rather than object identity: `apps` is refetched, and a
           new array of equal-but-not-identical objects would make indexOf miss. */
        accentIndex={apps.findIndex((a) => a.id === detailApp?.id)}
        open={detailApp !== null}
        onOpenChange={(open) => !open && setDetailApp(null)}
      />
    </section>
  );
}


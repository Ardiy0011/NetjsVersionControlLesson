"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { LandingApp } from "@/lib/landing";
import { Check} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getLandingIcon } from "./landing-icons";
import { accentStyleForIndex } from "./landing-accents";

/* Details for one ecosystem app, opened from the info button on its carousel card.

   Radix Dialog rather than the hand-rolled popover used by ask-tooltip: this is a
   true modal, so the focus trap, Escape handling and scroll lock come for free.
   It portals to <body>, which also gets it out of the section's scroll-reveal
   transform — a positioned overlay inside that wrapper would be clipped.

   No fetching here. Everything shown arrived with the card from
   /api/application/landing, so opening the dialog costs nothing. */
export function AppDetailDialog({
  app,
  accentIndex,
  open,
  onOpenChange,
}: {
  app: LandingApp | null;
  /* The app's position in the carousel. The palette is cycled by position, so the
     dialog needs the same index the card used or it would open in a different
     colour than the card the visitor just clicked. */
  accentIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!app) return null;

  const Icon = getLandingIcon(app.iconKey);
  const accent = accentStyleForIndex(accentIndex);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-2xl p-0 sm:max-w-xl">
        {/* Header band — the app's own accent, so the dialog reads as an
            extension of the card it opened from. */}
        <div className="relative overflow-hidden px-6 pt-6 pb-5" style={accent}>
          <Icon
            aria-hidden
            className="pointer-events-none absolute -right-4 -bottom-6 h-32 w-32 text-white/10"
            strokeWidth={1.5}
          />
          <DialogHeader className="relative space-y-2 text-left">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm">
              <Icon className="h-5 w-5" />
            </span>
            <DialogTitle className="font-display text-2xl font-bold text-white">
              {app.title}
            </DialogTitle>
            {app.tagline ? (
              <DialogDescription className="text-sm leading-relaxed text-white/90">
                {app.tagline}
              </DialogDescription>
            ) : null}
          </DialogHeader>
        </div>

        <div className="space-y-6 px-6 pt-2 pb-6">
          {app.cardImageUrl ? (
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-landing-line">
              <Image
                src={app.cardImageUrl}
                alt={`${app.title} in Siba Apps`}
                fill
                sizes="(max-width: 640px) 100vw, 576px"
                className="object-cover"
              />
            </div>
          ) : null}

          {app.summary ? (
            <p className="text-sm leading-relaxed whitespace-pre-line text-landing-muted">
              {app.summary}
            </p>
          ) : null}

          {/* Real modules from the catalog — omitted entirely when an app has
              none configured, rather than showing an empty heading. */}
          {app.modules.length > 0 ? (
            <div>
              <h4 className="font-display mb-3 text-sm font-bold text-landing-ink">
                What&apos;s included
              </h4>
              <ul className="space-y-2.5">
                {app.modules.map((module) => (
                  <li key={module.name} className="flex gap-2.5 text-sm">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-landing-blue/10 text-landing-blue">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                    </span>
                    <span className="text-landing-muted">
                      <span className="font-medium text-landing-ink">{module.name}</span>
                      {module.description ? ` — ${module.description}` : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <Button
            asChild
            className="h-11 w-full rounded-lg border-0 bg-landing-blue text-sm font-semibold text-white hover:bg-landing-blue-dark"
          >
            <Link href="/login">
              Get started with {app.title}
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}


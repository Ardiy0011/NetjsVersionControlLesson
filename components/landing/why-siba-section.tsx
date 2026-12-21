"use client";

import { useScrollReveal, reveal } from "@/hooks/use-scroll-reveal";
import { asset } from "@/services/service";
import {
  AppWindow,
  ChartNoAxesCombined,
  Landmark,
  Network,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { whySiba } from "./data";

type WhySibaFeature = (typeof whySiba)[number];

function BenefitCopy({
  feature,
  compact = false,
}: {
  feature: WhySibaFeature;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "" : "relative z-10"}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local SVG feature icon */}
      <img
        src={asset(feature.iconSrc)}
        alt=""
        className={`mb-4 ${compact ? "h-9 w-9" : "h-12 w-12"}`}
      />
      <h3
        className={`font-semibold tracking-tight text-white ${
          compact ? "mb-2 text-lg" : "mb-3 text-2xl sm:text-3xl"
        }`}
      >
        {feature.title}
      </h3>
      <p className="max-w-[42ch] text-sm leading-6 text-white/70 sm:text-[15px]">
        {feature.desc}
      </p>
    </div>
  );
}

export function WhySibaSection() {
  const ref = useScrollReveal<HTMLElement>();
  const [connected, secure, scalable] = whySiba;

  return (
    <section
      id="why-siba"
      ref={ref}
      className={`relative isolate overflow-hidden bg-landing-navy px-4 py-16 sm:px-6 md:px-8 md:py-20 ${reveal}`}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full text-landing-blue/15"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 72C214 28 385 112 626 76C865 40 1049 22 1440 70V120H0V72Z"
          fill="currentColor"
        />
        <path
          d="M0 91C249 49 415 127 682 91C957 54 1163 54 1440 88"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
          <div className="mb-5 flex items-center justify-center gap-4 text-xs font-bold tracking-[0.2em] text-landing-blue-light uppercase">
            <span aria-hidden="true" className="h-px w-12 bg-landing-blue/60 sm:w-20" />
            <span>Why Siba</span>
            <span aria-hidden="true" className="h-px w-12 bg-landing-blue/60 sm:w-20" />
          </div>
          <h2 className="font-display mb-5 text-3xl leading-tight font-bold tracking-tight text-white md:text-5xl">
            Built for enterprises.
            <br />
            Designed for growth.
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-7 text-white/65 md:text-base">
            Siba helps organizations streamline operations, reduce costs and make smarter
            decisions.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
          <div className="relative grid min-h-[360px] overflow-hidden rounded-3xl border border-[#24446b] bg-[#08172d] p-6 shadow-[0_24px_60px_-36px_rgba(0,0,0,0.8)] sm:p-8 md:grid-cols-[0.9fr_1.1fr] md:items-center md:gap-4 lg:min-h-[400px]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_48%,rgba(13,153,240,0.12),transparent_48%)]" />
            <BenefitCopy feature={connected} />

            <div
              aria-hidden="true"
              className="relative mx-auto mt-5 h-[220px] w-full max-w-[360px] md:mt-0 md:h-[280px]"
            >
              <svg
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 360 280"
                fill="none"
              >
                <path
                  d="M180 140 76 57M180 140 284 57M180 140 76 223M180 140 284 223"
                  stroke="#28649d"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                />
                <circle cx="180" cy="140" r="63" fill="#0c2442" stroke="#28649d" />
                <circle cx="180" cy="140" r="48" stroke="#1b4773" />
              </svg>

              <div className="absolute top-1/2 left-1/2 flex h-[88px] w-[100px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-2xl border border-[#3979b4] bg-[#102c4d] shadow-[0_12px_30px_-14px_rgba(13,153,240,0.65)]">
                <Network className="h-7 w-7 text-[#62c5ff]" strokeWidth={1.6} />
                <span className="h-1 w-10 rounded-full bg-[#2b679b]" />
              </div>

              <span className="absolute top-[12%] left-[12%] flex h-12 w-12 items-center justify-center rounded-xl border border-[#24466e] bg-[#0c2039] text-[#80cfff] shadow-lg">
                <Landmark className="h-5 w-5" />
              </span>
              <span className="absolute top-[12%] right-[12%] flex h-12 w-12 items-center justify-center rounded-xl border border-[#24466e] bg-[#0c2039] text-[#80cfff] shadow-lg">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="absolute bottom-[12%] left-[12%] flex h-12 w-12 items-center justify-center rounded-xl border border-[#24466e] bg-[#0c2039] text-[#80cfff] shadow-lg">
                <UsersRound className="h-5 w-5" />
              </span>
              <span className="absolute right-[12%] bottom-[12%] flex h-12 w-12 items-center justify-center rounded-xl border border-[#24466e] bg-[#0c2039] text-[#80cfff] shadow-lg">
                <ChartNoAxesCombined className="h-5 w-5" />
              </span>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            {[secure, scalable].map((feature) => (
              <div
                key={feature.title}
                className="flex min-h-[190px] items-center gap-5 rounded-3xl border border-[#203c5f] bg-[#0a1a31] p-6 shadow-[0_18px_44px_-32px_rgba(0,0,0,0.8)] sm:p-7"
              >
                <BenefitCopy feature={feature} compact />
              </div>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="mt-5 grid grid-cols-3 gap-3 sm:gap-5">
          <div className="flex h-[92px] items-center justify-center gap-3 rounded-2xl border border-[#1c3656] bg-[#08172b]/90 sm:h-[112px] sm:gap-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#28476a] bg-[#0d213b] text-[#74caff] sm:h-12 sm:w-12">
              <AppWindow className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
            </span>
            <span className="hidden h-10 w-px bg-[#24446b] sm:block" />
            <span className="flex gap-1.5 sm:gap-2">
              <i className="h-2 w-2 rounded-full bg-[#3cb6f4]" />
              <i className="h-2 w-2 rounded-full bg-[#3cb6f4]/60" />
              <i className="h-2 w-2 rounded-full bg-[#3cb6f4]/30" />
            </span>
          </div>

          <div className="flex h-[92px] items-center justify-center gap-3 rounded-2xl border border-[#1c3656] bg-[#08172b]/90 sm:h-[112px] sm:gap-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#28476a] bg-[#0d213b] text-[#74caff] sm:h-12 sm:w-12">
              <Network className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
            </span>
            <span className="flex items-center -space-x-1.5">
              <i className="h-3 w-3 rounded-full border border-[#0b1a30] bg-[#4bbdf6]" />
              <i className="h-4 w-4 rounded-full border border-[#0b1a30] bg-[#267bb7]" />
              <i className="h-3 w-3 rounded-full border border-[#0b1a30] bg-[#4bbdf6]" />
            </span>
          </div>

          <div className="flex h-[92px] items-center justify-center gap-3 rounded-2xl border border-[#1c3656] bg-[#08172b]/90 sm:h-[112px] sm:gap-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#28476a] bg-[#0d213b] text-[#74caff] sm:h-12 sm:w-12">
              <ChartNoAxesCombined className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.6} />
            </span>
            <span className="flex h-9 items-end gap-1 sm:h-11 sm:gap-1.5">
              <i className="h-3 w-1.5 rounded-t-sm bg-[#267bb7]" />
              <i className="h-5 w-1.5 rounded-t-sm bg-[#369cda]" />
              <i className="h-7 w-1.5 rounded-t-sm bg-[#58bff5]" />
              <i className="h-4 w-1.5 rounded-t-sm bg-[#369cda]" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

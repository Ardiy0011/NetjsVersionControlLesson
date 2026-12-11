"use client";

import { useScrollReveal, reveal } from "@/hooks/use-scroll-reveal";
import { asset } from "@/services/service";
import { whySiba } from "./data";

export function WhySibaSection() {
  const ref = useScrollReveal<HTMLElement>();

  return (
    // ---- Why Siba — dark band, three pillars. ----
    <section
      id="why-siba"
      ref={ref}
      className={`bg-landing-navy px-4 py-16 sm:px-6 md:px-8 md:py-8 ${reveal}`}
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <div className="mb-3 text-xs font-bold tracking-[0.18em] text-landing-blue-light uppercase">
            Why Siba
          </div>
          <h2 className="font-display mb-4 text-3xl leading-tight font-bold tracking-tight text-white md:text-4xl">
            Built for enterprises.
            <br />
            Designed for growth.
          </h2>
          <p className="text-sm leading-relaxed text-white/60 md:text-base">
            Siba helps organizations streamline operations, reduce costs and make smarter
            decisions.
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-3 sm:gap-8">
          {whySiba.map((feature) => (
            <div
              key={feature.title}
              className="group relative flex flex-col items-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-white/[0.08] via-white/[0.03] to-transparent p-7 text-center shadow-[0_8px_32px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-landing-blue/40 hover:from-white/[0.1] hover:shadow-[0_24px_48px_-16px_rgba(13,153,240,0.45)]"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute top-6 h-20 w-20 rounded-full bg-landing-blue/25 opacity-70 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
              />

              {/* eslint-disable-next-line @next/next/no-img-element -- local vector tile, no need for the optimizer */}
              <img
                src={asset(feature.iconSrc)}
                alt=""
                className="relative mb-4 h-12 w-12 transition-transform duration-300 ease-out group-hover:scale-110"
              />
              <h3 className="relative mb-2 text-lg font-bold text-white">{feature.title}</h3>
              <p className="relative text-sm leading-relaxed text-white/60">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

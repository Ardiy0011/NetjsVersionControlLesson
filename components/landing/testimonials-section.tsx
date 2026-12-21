"use client";

import { useScrollReveal, reveal } from "@/hooks/use-scroll-reveal";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { asset } from "@/services/service";
import { testimonials } from "./data";

export function TestimonialsSection() {
  const ref = useScrollReveal<HTMLElement>();

  /* Testimonial carousel — `active` is the featured card; the rest fan out behind it.
     `paused` freezes the auto-rotation while a visitor is interacting (hover/focus). */
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  /* Step the carousel, wrapping in both directions. */
  const rotate = (direction: number) =>
    setActive((i) => (i + direction + testimonials.length) % testimonials.length);

  /* Auto-advance every 5s, paused on hover/focus and for reduced-motion users. */
  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => setActive((i) => (i + 1) % testimonials.length), 5000);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    // ---- Testimonials — a layered, carousel-style showcase over a royal-blue gradient.
    //      The active card sits center-stage with a portrait + purple review panel;
    //      neighbours fan out behind it, scaled, dimmed and blurred to suggest depth and
    //      that more reviews are one click away. Auto-rotates; pauses on interaction.
    //      Portraits are monogram placeholders — swap for real photos. ----
    <section
      ref={ref}
      className={`relative isolate overflow-hidden bg-landing-navy px-4 py-16 sm:px-6 md:px-8 md:py-20 ${reveal}`}
      aria-roledescription="carousel"
      aria-label="Customer testimonials"
    >
      {/* Shared glow backdrop — the same artwork the pricing section uses, so the two
          dark closers read as one continuous band. */}
      <Image
        src={asset("/testimonial.png")}
        alt=""
        aria-hidden
        fill
        sizes="100vw"
        className="pointer-events-none absolute inset-0 -z-10 object-cover object-center"
      />

      <div className="relative z-10 mx-auto mb-14 max-w-2xl text-center">
        <div className="mb-3 text-xs font-bold tracking-[0.18em] text-white uppercase">
          Loved by teams everywhere
        </div>
        <h2 className="font-display mb-4 text-3xl leading-tight font-bold tracking-tight text-white md:text-5xl">
          Trusted by industry leaders.
        </h2>
      </div>

      {/* Carousel stage — perspective wrapper so the fanned cards get a subtle 3D tilt. */}
      <div
        className="relative z-10 mx-auto flex h-[420px] max-w-6xl items-center justify-center sm:h-[440px]"
        style={{ perspective: "1800px" }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        {testimonials.map((t, i) => {
          const n = testimonials.length;
          let d = i - active;
          if (d > n / 2) d -= n;
          if (d < -n / 2) d += n;
          const isActive = d === 0;
          const depth = Math.abs(d);

          return (
            <article
              key={t.name}
              aria-hidden={!isActive}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}`}
              onClick={() => !isActive && setActive(i)}
              style={{
                transform: `translate(-50%, -50%) translateX(${d * 58}%) scale(${1 - depth * 0.12}) rotateY(${d * -9}deg)`,
                opacity: depth > 2 ? 0 : isActive ? 1 : depth === 1 ? 0.9 : 0.7,
                filter: isActive ? "none" : `blur(${depth === 1 ? 0.5 : 1.5}px)`,
                zIndex: 30 - depth * 10,
                pointerEvents: depth > 2 ? "none" : "auto",
              }}
              className={`absolute top-1/2 left-1/2 flex h-[360px] w-[280px] flex-col justify-center overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#7c3aed] via-[#6d28d9] to-[#5b21b6] px-8 py-10 text-center shadow-[0_40px_80px_-30px_rgba(4,14,30,0.6)] transition-all duration-700 ease-out will-change-transform sm:h-[380px] sm:w-[340px] ${
                isActive ? "cursor-default" : "cursor-pointer"
              }`}
            >
              {/* Faint oversized quote mark, bottom-right. */}
              <Quote
                aria-hidden
                className="pointer-events-none absolute -right-3 -bottom-4 h-28 w-28 text-white/10"
                strokeWidth={1.5}
              />

              {/* Company logo — white mark on the purple card. */}
              <div className="relative mb-6 flex h-9 items-center justify-center">
                <Image
                  src={asset(t.logo.src)}
                  alt={t.role}
                  width={t.logo.width}
                  height={t.logo.height}
                  className="h-9 w-auto max-w-[75%] object-contain"
                />
              </div>

              <p className="relative text-sm leading-relaxed text-white/95 sm:text-base">
                &ldquo;{t.quote}&rdquo;
              </p>

              <div className="relative mt-6">
                <div className="text-sm font-bold text-white">{t.name}</div>
                <div className="mt-0.5 text-xs text-white/70">{t.role}</div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Controls — prev / next arrows flank a row of progress dots. */}
      <div className="relative z-10 mt-12 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => rotate(-1)}
          aria-label="Previous testimonial"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:bg-white hover:text-landing-blue"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          {testimonials.map((t, i) => (
            <button
              key={t.name}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Go to testimonial ${i + 1}`}
              aria-current={i === active}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                i === active ? "w-7 bg-white" : "w-2.5 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => rotate(1)}
          aria-label="Next testimonial"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 hover:scale-110 hover:bg-white hover:text-landing-blue"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}

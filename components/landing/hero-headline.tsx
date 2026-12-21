"use client";

import { useCallback, useRef } from "react";

/**
 * The hero headline, lit by a torch that follows the cursor — the micro1.ai
 * treatment.
 *
 * THERE IS EXACTLY ONE COPY OF THE TEXT, and that is the whole design. The first
 * attempt stacked a brighter duplicate on top and clipped it to a circle, which
 * cannot work: two separately-laid-out copies of the same words disagree about
 * wrapping and sub-pixel position, and the disagreement renders as ghosting —
 * double vision, exactly as reported. No amount of nudging fixes it, because the
 * second copy is the bug.
 *
 * Instead the light is painted INTO the glyphs: each line carries a radial
 * gradient (white at the cursor, falling off to the line's own resting colour)
 * and `background-clip: text`, so the paint is clipped to the letterforms
 * themselves. One text node, one layout, nothing to misalign, and nothing
 * rectangular anywhere.
 *
 * Each line is its OWN background box, so each gets its own --beam-x/--beam-y
 * measured against its own rect — a single shared coordinate space would put the
 * light in the wrong place on the second line.
 *
 * The hero owns content placement; this component keeps the single-copy headline
 * and carries the cursor-tracked light.
 */
export function HeroHeadline() {
  const ref = useRef<HTMLHeadingElement>(null);

  const track = useCallback((e: React.MouseEvent<HTMLHeadingElement>) => {
    const el = ref.current;
    if (!el) return;
    // Written straight onto the nodes instead of through React state: a
    // mousemove that re-renders on every pixel is how a hover effect starts
    // dropping frames.
    for (const line of el.querySelectorAll<HTMLElement>("[data-beam-line]")) {
      const box = line.getBoundingClientRect();
      line.style.setProperty("--beam-x", `${e.clientX - box.left}px`);
      line.style.setProperty("--beam-y", `${e.clientY - box.top}px`);
    }
  }, []);

  return (
    <h1
      ref={ref}
      onMouseMove={track}
      className="font-display hero-beam animate-fadeInUp mb-0 max-w-3xl text-4xl leading-[1.05] font-extrabold tracking-[-0.025em] text-balance sm:text-5xl lg:text-5xl xl:text-6xl"
      style={{ animationDelay: "0.2s", animationFillMode: "backwards" }}
    >
      {/* `block` rather than a <br />: an inline span that wraps is painted as
          one background box PER LINE FRAGMENT, which would restart the gradient
          on every visual line. A block is a single box. */}
      <span data-beam-line className="hero-beam-line block">
        One Platform.
      </span>
      <span data-beam-line className="hero-beam-line hero-beam-line--accent block lg:whitespace-nowrap">
        Every Business Operation.
      </span>
    </h1>
  );
}

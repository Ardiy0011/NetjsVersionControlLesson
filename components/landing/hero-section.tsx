import { Clock, Shield } from "lucide-react";
import Image from "next/image";
import { asset } from "@/services/service";
import { HeroHeadline } from "@/components/landing/hero-headline";

export function HeroSection() {
  return (
    // ---- Hero — the product shot is the background of the whole section; content is
    //      bottom-aligned over a dual scrim (vertical + horizontal), fading in on load. ----
    <section className="relative isolate flex min-h-[92vh] items-end overflow-hidden bg-landing-navy">
      <Image
        src={asset("/hero.png")}
        alt=""
        aria-hidden
        fill
        priority
        sizes="100vw"
        className="absolute inset-0 -z-10 object-cover object-center"
      />
      {/* Dual scrim — dark-to-light bottom-to-top so the copy sits on solid navy, and
          dark-to-transparent left-to-right so the dashboard shot still reads through. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-landing-navy via-landing-navy/70 to-landing-navy/30" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-landing-navy/90 via-landing-navy/30 to-transparent" />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-40 pb-20 sm:px-8 sm:pb-28 lg:px-10">
        <p
          className="animate-fadeInUp mb-4 text-xs font-semibold tracking-[0.25em] text-white/70 sm:text-sm"
          style={{ animationDelay: "0.1s", animationFillMode: "backwards" }}
        >
          Welcome to Siba Apps
        </p>

        {/* The headline, and nothing about the layout, is what changed here: it
            moved into its own component only so it can carry the cursor-tracked
            light. Same type, same spacing, same left alignment as before. */}
        <HeroHeadline />

        <p
          className="animate-fadeInUp mt-5 mb-8 max-w-xl text-[15px] leading-relaxed text-white/70 sm:text-base"
          style={{ animationDelay: "0.3s", animationFillMode: "backwards" }}
        >
          Run finance, insurance, HR, assets, analytics and more — all connected through one
          intelligent platform.
        </p>

        <div
          className="animate-fadeInUp flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-white/70"
          style={{ animationDelay: "0.5s", animationFillMode: "backwards" }}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25">
              <Clock className="h-3 w-3" />
            </span>
            <span>Quick setup</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25">
              <Shield className="h-3 w-3" />
            </span>
            <span>Enterprise security</span>
          </div>
        </div>
      </div>
    </section>
  );
}

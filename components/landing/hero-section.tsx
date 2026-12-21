import { Clock, Shield } from "lucide-react";
import Image from "next/image";
import { asset } from "@/services/service";
import { HeroHeadline } from "@/components/landing/hero-headline";

export function HeroSection() {
  return (
    <section className="relative isolate flex min-h-[92vh] items-center overflow-hidden bg-landing-navy">
      <Image
        src={asset("/siba-hero-tech.png")}
        alt=""
        aria-hidden
        fill
        priority
        sizes="100vw"
        className="absolute inset-0 -z-10 object-cover object-center"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-landing-navy via-landing-navy/85 to-landing-navy/45 lg:bg-gradient-to-r lg:from-landing-navy/95 lg:via-landing-navy/75 lg:to-landing-navy/20" />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-40 pb-16 sm:px-8 sm:pt-44 sm:pb-20 lg:px-10 lg:py-32">
        <div className="flex max-w-3xl flex-col items-start justify-center">
          <p
            className="animate-fadeInUp mb-5 text-xs font-semibold tracking-[0.22em] text-white/75 sm:text-sm"
            style={{ animationDelay: "0.1s", animationFillMode: "backwards" }}
          >
            Welcome to Siba Apps
          </p>

          <HeroHeadline />

          <p
            className="animate-fadeInUp mt-6 max-w-lg text-base leading-7 text-white/80"
            style={{ animationDelay: "0.3s", animationFillMode: "backwards" }}
          >
            Run finance, insurance, HR, assets, analytics and more — all connected through one
            intelligent platform.
          </p>

          <div
            className="animate-fadeInUp mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-white/70"
            style={{ animationDelay: "0.5s", animationFillMode: "backwards" }}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-landing-blue-light/35 text-landing-blue-light">
                <Clock className="h-3 w-3" />
              </span>
              <span>Quick setup</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-landing-blue-light/35 text-landing-blue-light">
                <Shield className="h-3 w-3" />
              </span>
              <span>Enterprise security</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

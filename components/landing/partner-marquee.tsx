import Image from "next/image";
import { asset } from "@/services/service";
import { partnerLogos } from "./data";

export function PartnerMarquee() {
  return (
    // ---- Partner logo strip — infinite sliding marquee. ----
    <section className="border-y border-white/5 bg-landing-navy-soft py-8">
      {/* Track masks its edges so logos fade in/out instead of hard-cutting. */}
      <div className="marquee-track group overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <div className="animate-marquee flex w-max items-center gap-x-16">
          {/* Two copies back-to-back → the -50% shift lands on an identical frame. */}
          {[...partnerLogos, ...partnerLogos].map((logo, i) => (
            <Image
              key={`${logo.src}-${i}`}
              src={asset(logo.src)}
              alt={logo.alt}
              width={logo.width}
              height={logo.height}
              aria-hidden={i >= partnerLogos.length}
              className="h-[2.2rem] w-auto shrink-0 opacity-80 transition-opacity hover:opacity-100"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

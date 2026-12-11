"use client";

import { Button } from "@/components/ui/button";
import { useScrollReveal, reveal } from "@/hooks/use-scroll-reveal";
import { Check, Loader2, Mail, MapPin, MessageSquare, Phone, Send, UserRound } from "lucide-react";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { ROUTES, asset } from "@/services/service";

/* Ghost input styling shared by the Contact form fields — translucent on the glow
   backdrop, brightening on focus. `ghost-autofill` (globals.css) keeps Chrome's
   autofill from repainting the field pale with dark text. */
const GHOST_INPUT =
  "ghost-autofill w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-white placeholder:text-white/45 transition-colors duration-200 focus:border-landing-blue focus:bg-white/[0.1] focus:outline-none";

/* The left-prefixed icon inside a ghost input (vertically centred). */
const GHOST_ICON =
  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45";

export function ContactSection() {
  const ref = useScrollReveal<HTMLElement>();

  /* Contact section form. `sent` swaps the button label to a confirmation; `submitting`
     guards the submit. Posts to the same /api/contact route as the Ask tooltip.
     `website` is a honeypot — hidden from people, irresistible to bots. */
  const [contactForm, setContactForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    message: "",
    website: "",
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const updateContact = (field: keyof typeof contactForm, value: string) =>
    setContactForm((f) => ({ ...f, [field]: value }));

  /* Submit the contact section — folds first/last into one name, then posts to
     /api/contact and confirms inline.

     The response is checked rather than assumed: enquiries are now persisted, so
     telling someone "Message sent" when it wasn't would lose a real lead. */
  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactSubmitting(true);
    setContactError(null);
    try {
      const res = await fetch(ROUTES.contact, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${contactForm.firstName} ${contactForm.lastName}`.trim(),
          email: contactForm.email,
          phone: contactForm.phone,
          message: contactForm.message,
          source: "contact-section",
          website: contactForm.website,
        }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setContactError(
          typeof json?.message === "string" && json.message
            ? json.message
            : "We couldn't send your message. Please try again.",
        );
        return;
      }

      setContactSent(true);
    } catch {
      setContactError(
        "We couldn't reach our servers. Check your connection and try again, or email us directly.",
      );
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    // ---- Contact — split hero over the glow backdrop: pitch + quick contact on the
    //      left, a translucent enquiry form on the right. Posts to /api/contact. ----
    <section
      id="contact"
      ref={ref}
      className={`relative isolate overflow-hidden bg-landing-navy px-4 py-20 sm:px-6 md:px-8 md:py-8 ${reveal}`}
    >
      <Image
        src={asset("/glow.png")}
        alt=""
        aria-hidden
        fill
        sizes="100vw"
        className="pointer-events-none absolute inset-0 -z-10 object-cover object-center"
      />
      {/* Light scrim on the left only — just enough to keep the heading legible while
          letting the background image show through. */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-landing-navy/60 via-landing-navy/10 to-transparent" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Left — pitch + quick contact. */}
        <div>
          <div className="mb-4 text-xs font-bold tracking-[0.22em] text-landing-blue-light uppercase">
            Get in touch
          </div>
          <h2 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-white md:text-5xl">
            Ready to get
            <br />
            started with Siba?
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/70 md:text-base">
            Tell us about your business and what you&apos;d like to achieve. Our team will get back
            to you with the right plan — usually within one business day.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button
              asChild
              className="h-12 rounded-full border-0 bg-landing-blue px-7 text-sm font-semibold text-white shadow-[0_12px_28px_-12px_rgba(13,153,240,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-landing-blue-dark"
            >
              <a href="mailto:info@sibatechnologies.com">Email us directly</a>
            </Button>
            <a
              href="tel:+233 50 553 3322"
              className="text-sm font-medium text-white/80 transition-colors hover:text-white"
            >
              or call +233 50 553 3322
            </a>
            <a
              href="tel:+233 24 222 3516"
              className="text-sm font-medium text-white/80 transition-colors hover:text-white"
            >+233 24 222 3516
            </a>
          </div>

          <ul className="mt-10 space-y-4 text-sm text-white/80">
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-landing-blue-light">
                <MapPin className="h-4 w-4" />
              </span>
              2nd Floor, Anum Yemoh PlazaLagos Avenue, East-Legon, Accra, Ghana
            </li>
          </ul>
        </div>
        {/* Right — translucent form panel. */}
        <div className="rounded-3xl border border-white/12 bg-white/[0.06] p-6 backdrop-blur-2xl sm:p-8 md:p-10">
          <h3 className="font-display mb-6 text-xl font-bold text-white">Contact Us</h3>
          <form onSubmit={handleContactSubmit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="relative">
                <UserRound className={GHOST_ICON} />
                <input
                  type="text"
                  required
                  placeholder="First name"
                  aria-label="First name"
                  value={contactForm.firstName}
                  onChange={(e) => updateContact("firstName", e.target.value)}
                  className={`${GHOST_INPUT} pl-11`}
                />
              </div>
              <div className="relative">
                <UserRound className={GHOST_ICON} />
                <input
                  type="text"
                  required
                  placeholder="Last name"
                  aria-label="Last name"
                  value={contactForm.lastName}
                  onChange={(e) => updateContact("lastName", e.target.value)}
                  className={`${GHOST_INPUT} pl-11`}
                />
              </div>
            </div>

            <div className="relative">
              <Mail className={GHOST_ICON} />
              <input
                type="email"
                required
                placeholder="Your email"
                aria-label="Your email"
                value={contactForm.email}
                onChange={(e) => updateContact("email", e.target.value)}
                className={`${GHOST_INPUT} pl-11`}
              />
            </div>

            <div className="relative">
              <Phone className={GHOST_ICON} />
              <input
                type="tel"
                inputMode="tel"
                placeholder="Phone number"
                aria-label="Phone number"
                value={contactForm.phone}
                // Keep only phone-legal characters — digits, +, spaces, ( ) and -.
                onChange={(e) => updateContact("phone", e.target.value.replace(/[^\d+\s()-]/g, ""))}
                className={`${GHOST_INPUT} pl-11`}
              />
            </div>

            <div className="relative">
              <MessageSquare className="pointer-events-none absolute top-4 left-3.5 h-4 w-4 text-white/45" />
              <textarea
                rows={4}
                required
                placeholder="Message"
                aria-label="Message"
                value={contactForm.message}
                onChange={(e) => updateContact("message", e.target.value)}
                className={`${GHOST_INPUT} resize-none pl-11`}
              />
            </div>

            {/* Honeypot — off-screen rather than display:none, since some bots skip
                hidden fields. Never announced to assistive tech, never tab-reachable. */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              value={contactForm.website}
              onChange={(e) => updateContact("website", e.target.value)}
              className="absolute -left-[9999px] h-px w-px opacity-0"
            />

            {contactError ? (
              <p role="alert" className="text-sm leading-relaxed text-red-300">
                {contactError}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={contactSubmitting || contactSent}
              className="mt-1 h-12 w-full rounded-full border-0 bg-white text-sm font-semibold text-landing-navy transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/90 disabled:opacity-80"
            >
              {contactSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : contactSent ? (
                <>
                  <Check className="mr-2 h-4 w-4" strokeWidth={3} />
                  Message sent
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Submit Request
                </>
              )}
            </Button>

            {/* Company note — reassures the visitor about how their details are handled. */}
            <p className="mt-2 text-center text-xs leading-relaxed text-white/50">
              At Siba Apps, your privacy matters. Anything you share stays internal, confidential
              and secure — we&apos;ll only use it to respond to your enquiry.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import { Check, Loader2, Mail, Phone, Send, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { IconType } from "./data";
import { ROUTES } from "@/services/service";

/* Labelled, icon-prefixed input used by the Ask-a-question modal. */
function AskField({
  id,
  label,
  icon: Icon,
  type,
  placeholder,
  value,
  onChange,
  required,
}: {
  id: string;
  label: string;
  icon: IconType;
  type: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-200">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-300" />
        <input
          id={id}
          type={type}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-[#071426] py-2.5 pr-3.5 pl-10 text-sm text-white placeholder:text-slate-500 transition-colors duration-200 focus:border-sky-400/60 focus:bg-[#0b1b30] focus:outline-none"
        />
      </div>
    </div>
  );
}

/* Ask-tooltip placement → which way the panel zooms out of the button
   (transform-origin toward the button). Position itself is computed in JS —
   the panel is portaled to <body> with fixed, viewport-clamped coordinates. */
const ASK_PANEL_ORIGIN: Record<"top" | "bottom" | "left" | "right", string> = {
  top: "origin-bottom",
  bottom: "origin-top",
  left: "origin-right",
  right: "origin-left",
};

/* The little tip, rotated 45° and pushed onto the button-facing edge. The two lit
   borders are the ones that show as the outward "point". Its position along the
   edge is set inline so it keeps pointing at the button even when the panel is
   clamped away from it. */
const ASK_CARET_POS: Record<"top" | "bottom" | "left" | "right", string> = {
  top: "-bottom-1.5 border-r border-b border-white/10 bg-[#0b1b30]",
  bottom: "-top-1.5 border-0 bg-[#0b1b30]",
  left: "-right-1.5 border-t border-r border-white/10 bg-[#0b1b30]",
  right: "-left-1.5 border-b border-l border-white/10 bg-[#0b1b30]",
};

export function AskTooltip() {
  const askAnchorRef = useRef<HTMLDivElement | null>(null);
  const askPanelRef = useRef<HTMLDivElement | null>(null);

  /* "Ask a question" tooltip — points at the button and auto-places to whichever side
     has room. `mounted` keeps it in the DOM through the close animation; `shown` drives
     the zoom in/out. `sent` swaps the form for a thank-you; `submitting` guards submit. */
  const [askMounted, setAskMounted] = useState(false);
  const [askShown, setAskShown] = useState(false);
  const [askPlacement, setAskPlacement] = useState<"top" | "bottom" | "left" | "right">("top");
  /* Fixed viewport coords for the portaled panel, plus where along its edge the
     caret sits so it keeps pointing at the button after clamping. */
  const [askPos, setAskPos] = useState({ top: 0, left: 0, caretTop: 0, caretLeft: 0 });
  const [askSent, setAskSent] = useState(false);
  const [askSubmitting, setAskSubmitting] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  /* `website` is a honeypot — hidden from people, irresistible to bots. */
  const [askForm, setAskForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    website: "",
  });

  /* While the tooltip is open: close on Escape, and re-pick its side when the viewport
     changes (resize / scroll) so it never drifts off-screen. */
  useEffect(() => {
    if (!askMounted) return;
    /* Re-run once the panel is actually in the DOM so clamping uses its real height. */
    computeAskPlacement();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAsk();
    };
    /* Follow the button while it's on screen; once it scrolls out of view, close —
       the panel is portaled to <body>, so without this it would trail the visitor
       across the whole page. */
    const onReflow = () => {
      const r = askAnchorRef.current?.getBoundingClientRect();
      if (r && (r.bottom < 0 || r.top > window.innerHeight)) {
        closeAsk();
        return;
      }
      computeAskPlacement();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow);
    };
  }, [askMounted]);

  /* Pick the side with enough room, preferring top → bottom → right → left, and falling
     back to whichever side simply has the most space. Then pin the panel to fixed
     viewport coordinates next to the button, clamped below the floating navbar and
     inside the viewport — so it is always fully visible, never sliding under the nav
     or getting painted over by the next section, no matter the scroll position. */
  const computeAskPlacement = () => {
    const el = askAnchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const PANEL_W = Math.min(380, vw * 0.86);
    const PANEL_H = askPanelRef.current?.offsetHeight ?? 540;
    const GAP = 16;
    const NAV_SAFE = 96; // keep clear of the floating navbar

    const space = {
      top: r.top - NAV_SAFE,
      bottom: vh - r.bottom,
      right: vw - r.right,
      left: r.left,
    };

    let next: "top" | "bottom" | "left" | "right";
    if (space.top >= PANEL_H + GAP) next = "top";
    else if (space.bottom >= PANEL_H + GAP) next = "bottom";
    else if (space.right >= PANEL_W + GAP) next = "right";
    else if (space.left >= PANEL_W + GAP) next = "left";
    else {
      next = (Object.keys(space) as (keyof typeof space)[]).reduce((a, b) =>
        space[a] >= space[b] ? a : b,
      );
    }

    /* Ideal spot beside the button… */
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let top: number;
    let left: number;
    if (next === "top") {
      top = r.top - 12 - PANEL_H;
      left = cx - PANEL_W / 2;
    } else if (next === "bottom") {
      top = r.bottom + 12;
      left = cx - PANEL_W / 2;
    } else {
      top = cy - PANEL_H / 2;
      left = next === "right" ? r.right + 12 : r.left - 12 - PANEL_W;
    }

    /* …clamped so the whole panel stays on screen, below the navbar. */
    top = Math.min(Math.max(top, NAV_SAFE), Math.max(vh - PANEL_H - GAP, NAV_SAFE));
    left = Math.min(Math.max(left, GAP), Math.max(vw - PANEL_W - GAP, GAP));

    setAskPlacement(next);
    setAskPos({
      top,
      left,
      caretTop: Math.min(Math.max(cy - top - 6, 24), PANEL_H - 24),
      caretLeft: Math.min(Math.max(cx - left - 6, 24), PANEL_W - 24),
    });
  };

  /* Mount, then flip `shown` on the next frame so the zoom-in transition actually runs
     (mounting already-shown would skip straight to the end state). */
  const openAsk = () => {
    computeAskPlacement();
    setAskMounted(true);
    requestAnimationFrame(() => setAskShown(true));
  };

  /* Zoom out first, then unmount + reset once the transition has played, so the form
     (or thank-you) never visibly flips back mid-animation. */
  const closeAsk = () => {
    setAskShown(false);
    window.setTimeout(() => {
      setAskMounted(false);
      setAskSent(false);
      setAskError(null);
      setAskForm({ name: "", email: "", phone: "", message: "", website: "" });
    }, 260);
  };

  const updateAsk = (field: keyof typeof askForm, value: string) =>
    setAskForm((f) => ({ ...f, [field]: value }));

  /* Deliver the enquiry to the contact route, then show the thank-you.

     The response is checked rather than assumed: enquiries are now persisted, so
     showing "Message received" for one that wasn't would lose a real question. */
  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAskSubmitting(true);
    setAskError(null);
    try {
      const res = await fetch(ROUTES.contact, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...askForm, source: "ask-tooltip" }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setAskError(
          typeof json?.message === "string" && json.message
            ? json.message
            : "We couldn't send your question. Please try again.",
        );
        return;
      }

      setAskSent(true);
    } catch {
      setAskError("We couldn't reach our servers. Check your connection and try again.");
    } finally {
      setAskSubmitting(false);
    }
  };

  return (
    // The anchor only measures the button — the panel itself is portaled to <body>
    // so the section's reveal transform and the fixed navbar can never clip or cover it.
    <div className="mt-7 flex justify-center">
      <div ref={askAnchorRef} className="relative">
        <Button
          type="button"
          onClick={() => (askMounted ? closeAsk() : openAsk())}
          aria-expanded={askMounted}
          className="relative z-30 h-12 rounded-full border-0 bg-landing-blue px-8 text-sm font-semibold text-white shadow-[0_12px_28px_-12px_rgba(13,153,240,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-landing-blue-dark hover:shadow-[0_16px_32px_-12px_rgba(13,153,240,0.85)]"
        >
          Ask a Question
        </Button>

        {askMounted &&
          createPortal(
            <>
              {/* Transparent click-away layer — closes on an outside click without
                  a dark modal backdrop, keeping the "same page" feel. */}
              <div className="fixed inset-0 z-40" onClick={closeAsk} aria-hidden />
              <div
                ref={askPanelRef}
                role="dialog"
                aria-modal="false"
                aria-labelledby="ask-title"
                style={{ top: askPos.top, left: askPos.left, width: "min(86vw, 380px)" }}
                className={`fixed z-[60] rounded-3xl border border-white/10 bg-[#0b1b30] text-white shadow-[0_40px_90px_-20px_rgba(0,0,0,0.72)] transition-all duration-300 ease-out ${ASK_PANEL_ORIGIN[askPlacement]} ${
                  askShown
                    ? "scale-100 opacity-100"
                    : "pointer-events-none scale-90 opacity-0"
                }`}
              >
                {/* Blue header band. */}
                <div className="relative overflow-hidden rounded-t-3xl border-b border-white/10 bg-gradient-to-br from-[#102744] to-[#0b1b30] px-6 py-5 text-left text-white">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -top-8 -right-6 h-32 w-32 rounded-full bg-sky-400/10 blur-2xl"
                  />
                  <button
                    type="button"
                    onClick={closeAsk}
                    aria-label="Close"
                    className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-200 transition-colors duration-200 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <h3 id="ask-title" className="font-display text-lg font-bold">
                    {askSent ? "Message received" : "Ask a Question"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    {askSent
                      ? "Thanks for reaching out."
                      : "Leave your details and our team will get back to you."}
                  </p>
                </div>

                {askSent ? (
                  /* Thank-you state. */
                  <div className="flex flex-col items-center px-6 py-8 text-center">
                    <span className="animate-pop mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-landing-blue/10 text-sky-300">
                      <Check className="h-7 w-7" strokeWidth={3} />
                    </span>
                    <h4 className="font-display mb-2 text-base font-bold text-white">
                      We&apos;ll be in touch soon
                    </h4>
                    <p className="mb-6 max-w-xs text-sm leading-relaxed text-slate-300">
                      Your message is on its way to our team. We usually reply within one
                      business day.
                    </p>
                    <Button
                      type="button"
                      onClick={closeAsk}
                      className="h-11 rounded-full border-0 bg-landing-blue px-8 text-sm font-semibold text-white hover:bg-landing-blue-dark"
                    >
                      Done
                    </Button>
                  </div>
                ) : (
                  /* Enquiry form. */
                  <form
                    onSubmit={handleAskSubmit}
                    className="flex flex-col gap-3.5 px-6 py-5 text-left"
                  >
                    <AskField
                      id="ask-name"
                      label="Full name"
                      icon={UserRound}
                      type="text"
                      placeholder="Full Name"
                      value={askForm.name}
                      onChange={(v) => updateAsk("name", v)}
                      required
                    />
                    <AskField
                      id="ask-email"
                      label="Email"
                      icon={Mail}
                      type="email"
                      placeholder="abc@xyz.com"
                      value={askForm.email}
                      onChange={(v) => updateAsk("email", v)}
                      required
                    />
                    <AskField
                      id="ask-phone"
                      label="Phone number"
                      icon={Phone}
                      type="tel"
                      placeholder="+233 20 000 0000"
                      value={askForm.phone}
                      onChange={(v) => updateAsk("phone", v)}
                      required
                    />

                    <div>
                      <label
                        htmlFor="ask-message"
                        className="mb-1.5 block text-xs font-semibold text-slate-200"
                      >
                        Message
                      </label>
                      <textarea
                        id="ask-message"
                        rows={3}
                        required
                        value={askForm.message}
                        onChange={(e) => updateAsk("message", e.target.value)}
                        placeholder="How can we help?"
                        className="w-full resize-none rounded-xl border border-white/10 bg-[#071426] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors duration-200 focus:border-sky-400/60 focus:bg-[#0b1b30] focus:outline-none"
                      />
                    </div>

                    {/* Honeypot — off-screen rather than display:none, since some bots
                        skip hidden fields. Not announced, not tab-reachable. */}
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden
                      value={askForm.website}
                      onChange={(e) => updateAsk("website", e.target.value)}
                      className="absolute -left-[9999px] h-px w-px opacity-0"
                    />

                    {askError ? (
                      <p role="alert" className="text-xs leading-relaxed text-red-300">
                        {askError}
                      </p>
                    ) : null}

                    <Button
                      type="submit"
                      disabled={askSubmitting}
                      className="mt-1 h-12 w-full rounded-full border-0 bg-landing-blue text-sm font-semibold text-white transition-colors duration-200 hover:bg-landing-blue-dark disabled:opacity-70"
                    >
                      {askSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Sending…
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          Send message
                        </>
                      )}
                    </Button>
                  </form>
                )}

                {/* Caret — the tip, rotated onto the button-facing edge, slid along
                it to keep pointing at the button. */}
                <span
                  aria-hidden
                  style={
                    askPlacement === "left" || askPlacement === "right"
                      ? { top: askPos.caretTop }
                      : { left: askPos.caretLeft }
                  }
                  className={`absolute h-3 w-3 rotate-45 ${ASK_CARET_POS[askPlacement]}`}
                />
              </div>
            </>,
            document.body,
          )}
      </div>
    </div>
  );
}

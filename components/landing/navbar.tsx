"use client";

import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { navLinks } from "./data";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    // ---- Navbar — fixed glass capsule; transparent over the hero, solid once scrolled. ----
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[padding] duration-300 ${scrolled ? "py-3" : "py-5"}`}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div
          className={`flex items-center justify-between gap-4 rounded-full px-4 py-2.5 transition-all duration-300 sm:px-5 ${
            scrolled
              ? "border border-white/10 bg-landing-navy-soft/90 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.6)] backdrop-blur-xl"
              : "border border-white/15 bg-white/5 backdrop-blur-sm"
          }`}
        >
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Siba <span className="text-landing-blue-light">Apps</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="hidden rounded-full font-medium text-white/85 hover:bg-white/10 hover:text-white lg:inline-flex"
            >
              <Link href="/login">Sign in</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="hidden h-10 rounded-full border-0 bg-landing-blue px-5 font-semibold text-white hover:bg-landing-blue-dark lg:inline-flex"
            >
              <Link href="/signup">Sign Up</Link>
            </Button>

            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu — CSS grid-rows trick animates height without measuring content. */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-out lg:hidden ${
          mobileOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="mx-auto w-full max-w-7xl overflow-hidden px-5 sm:px-8 lg:px-10">
          <div className="mt-3 flex flex-col gap-1 rounded-3xl border border-white/10 bg-landing-navy p-4 shadow-2xl shadow-black/50">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-3 text-base font-medium text-white/90 hover:bg-white/10"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-4 py-3 text-base font-medium text-white/90 hover:bg-white/10"
            >
              Sign in
            </Link>
            <Button
              asChild
              className="mt-2 h-11 w-full rounded-full border-0 bg-landing-blue font-semibold text-white hover:bg-landing-blue-dark"
              onClick={() => setMobileOpen(false)}
            >
              <Link href="/signup">Sign Up</Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

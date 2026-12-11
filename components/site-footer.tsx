"use client"

import { useState, useEffect } from "react"
import Link from "next/link"

export function SiteFooter() {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())

  useEffect(() => {
    setCurrentYear(new Date().getFullYear())
  }, [])

  return (
    <footer className="border-outline/60 bg-surface-lowest/80 sticky bottom-0 left-0 z-10 mt-auto w-full border-t py-0 backdrop-blur">
      <div className="container flex flex-col items-center justify-between gap-2 md:h-14 md:flex-row md:py-0">
        <div className="text-ink-muted text-center text-sm md:text-left">
          <span>&copy; {currentYear} Siba Apps. All rights reserved.</span>
        </div>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/privacy-policy" className="text-ink-muted hover:text-link transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms-of-service" className="text-ink-muted hover:text-link transition-colors">
            Terms of Service
          </Link>
          <Link href="/help-center" className="text-ink-muted hover:text-link transition-colors">
            Help Center
          </Link>
        </nav>
      </div>
    </footer>
  )
}

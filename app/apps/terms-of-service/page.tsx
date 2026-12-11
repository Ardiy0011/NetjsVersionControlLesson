import type { Metadata } from "next"
import { TermsOfServiceDoc } from "@/components/legal/terms-of-service-doc"

/** In-shell copy — see the note on /apps/privacy-policy. */
export const metadata: Metadata = {
  title: "Terms of Service — Siba Apps",
  robots: { index: false, follow: false },
}

export default function AppsTermsOfServicePage() {
  return <TermsOfServiceDoc base="/apps" embedded />
}

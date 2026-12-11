import type { Metadata } from "next"
import { TermsOfServiceDoc } from "@/components/legal/terms-of-service-doc"

export const metadata: Metadata = {
  title: "Terms of Service — Siba Apps",
  description: "The terms governing your use of the Siba Apps platform.",
}

/**
 * The public, signed-out copy — see the note on the Privacy Policy page; the
 * in-shell twin is /apps/terms-of-service.
 */
export default function TermsOfServicePage() {
  return <TermsOfServiceDoc />
}

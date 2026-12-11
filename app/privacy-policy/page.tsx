import type { Metadata } from "next"
import { PrivacyPolicyDoc } from "@/components/legal/privacy-policy-doc"

export const metadata: Metadata = {
  title: "Privacy Policy — Siba Apps",
  description: "How Siba Apps collects, uses, and protects your personal data.",
}

/**
 * The public, signed-out copy — its own brand bar, no app shell. Linked from the
 * signup and registration forms, which are reached before there is a session.
 * Signed-in readers get /apps/privacy-policy instead, which renders the same
 * document in the content area.
 */
export default function PrivacyPolicyPage() {
  return <PrivacyPolicyDoc />
}

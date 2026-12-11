import type { Metadata } from "next"
import { InvitationAcceptance } from "@/components/invitation-acceptance"

/**
 * Public recipient route for organization invitations — the emailed link lands
 * here as {origin}/organization-invitation#mode=new|existing&token=…
 * The fragment never reaches the server; the client component reads and
 * immediately strips it. Kept out of search indexes by design.
 */
export const metadata: Metadata = {
  title: "Organization invitation",
  robots: { index: false, follow: false },
}

export default function OrganizationInvitationPage() {
  return <InvitationAcceptance />
}

import Link from "next/link"

import { LegalLayout, LegalNote } from "@/components/legal-layout"
import { LEGAL_META, LEGAL_VERSIONS } from "@/lib/legal"

/**
 * The Terms of Service prose — one copy, two hosts.
 *
 * `app/terms-of-service` renders it standalone (reachable signed-out, linked
 * from the signup and registration forms); `app/apps/terms-of-service` renders
 * it inside the app shell's content area. `base` keeps the cross-references on
 * whichever side the reader came in on.
 */
export function TermsOfServiceDoc({ base = "", embedded = false }: { base?: string; embedded?: boolean }) {
  const { version, effectiveDate } = LEGAL_VERSIONS.terms
  return (
    <LegalLayout
      title="Terms of Service"
      version={version}
      effectiveDate={effectiveDate}
      base={base}
      embedded={embedded}
    >
      <p>
        These Terms govern your access to and use of <strong>{LEGAL_META.product}</strong> (the
        &ldquo;Platform&rdquo;), operated by <strong>{LEGAL_META.operator}</strong>. Please read
        them — by using the Platform you agree to them.
      </p>

      <h2>1. Acceptance of these Terms</h2>
      <p>
        By creating an account, accepting these Terms when prompted, or using the Platform, you
        agree to be bound by them and by our{" "}
        <Link href={`${base}/privacy-policy`}>Privacy Policy</Link>. If you are accepting on behalf of an
        organization, you confirm you are authorised to bind that organization.
      </p>

      <h2>2. Eligibility</h2>
      <p>
        You must be at least 18 and capable of entering a binding contract. The Platform is a
        business tool and is not intended for personal or household use.
      </p>

      <h2>3. Description of the Service</h2>
      <p>
        The Platform is a multi-tenant portal through which organizations and individuals subscribe
        to and access business applications. Each account operates within an{" "}
        <strong>organization</strong> — either a personal workspace or a company. Available
        applications, features, and seat limits depend on your subscription plan.
      </p>

      <h2>4. Accounts and security</h2>
      <ul>
        <li>You are responsible for the accuracy of your account details.</li>
        <li>
          You are responsible for keeping your credentials confidential and for all activity under
          your account.
        </li>
        <li>Do not share your account. Tell us promptly of any suspected unauthorised access.</li>
        <li>
          Administrators of your organization may add, suspend, or remove members and control app
          access.
        </li>
      </ul>

      <h2>5. Subscriptions, billing, and renewals</h2>
      <ul>
        <li>Paid subscriptions begin once payment is recorded and approved.</li>
        <li>
          Plans may cap the number of seats. Exceeding the cap requires an upgrade.
        </li>
        <li>
          Cancellation takes effect <strong>at the end of the current billing period</strong> —
          access continues until then and the subscription will not renew. Trials cancel immediately.
        </li>
        <li>
          Fees are exclusive of taxes unless stated. Invoices are payable by the due date shown.
        </li>
      </ul>

      <h2>6. Your data and content</h2>
      <p>
        You retain all rights in the data you enter into the applications. You grant us a limited
        licence to host and process it solely to provide the Platform. Where your organization
        subscribes on your behalf, that organization controls its data — including access to it and
        its deletion.
      </p>

      <h2>7. Acceptable use</h2>
      <p>You must not:</p>
      <ul>
        <li>break the law or infringe anyone&rsquo;s rights;</li>
        <li>probe, scan, or attempt to breach the Platform&rsquo;s security or access controls;</li>
        <li>attempt to access another organization&rsquo;s data (tenant isolation is a security boundary);</li>
        <li>upload malware, or disrupt or overload the Platform;</li>
        <li>reverse-engineer, resell, or sublicense the Platform without our written permission.</li>
      </ul>

      <h2>8. Availability — &ldquo;as is&rdquo;</h2>
      <p>
        We work to keep the Platform available and accurate, but it is provided{" "}
        <strong>&ldquo;as is&rdquo; and &ldquo;as available&rdquo;</strong> without warranties of
        any kind. We do not warrant uninterrupted or error-free operation, and we may perform
        maintenance that temporarily limits access.
      </p>

      <h2>9. Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, we are not liable for indirect, incidental, special,
        or consequential loss, or for loss of profits, revenue, goodwill, or data. Our total
        aggregate liability arising out of the Platform is limited to the fees you paid us in the{" "}
        <strong>twelve (12) months</strong> preceding the event giving rise to the claim. Nothing
        limits liability that cannot be limited by law.
      </p>

      <h2>10. Indemnification</h2>
      <p>
        You agree to indemnify {LEGAL_META.operator} against claims arising from your misuse of the
        Platform, your content, or your breach of these Terms.
      </p>

      <h2>11. Privacy and data protection</h2>
      <p>
        We process personal data as described in our <Link href={`${base}/privacy-policy`}>Privacy Policy</Link>,
        in line with Ghana&rsquo;s Data Protection Act, 2012 (Act 843).
      </p>

      <h2>12. Intellectual property</h2>
      <p>
        The Platform, its applications, branding, and design are owned by {LEGAL_META.operator} and
        its licensors. These Terms grant you a limited, non-exclusive, non-transferable right to use
        the Platform in accordance with your subscription.
      </p>

      <h2>13. Suspension and termination</h2>
      <p>
        We may suspend or terminate access for breach of these Terms, non-payment, or where required
        by law. You may stop using the Platform at any time; cancellation of paid plans is governed
        by section 5.
      </p>

      <h2>13a. Account deletion and your data</h2>
      <p>
        You may delete your account at any time from your account settings. If your account has no
        organization ties, deletion takes effect immediately and cannot be undone. If your account
        is attached to an organization — as an owner or a member — deletion takes effect{" "}
        <strong>30 days after your request</strong>. This window exists so that data referenced by
        the organization can be handed over or removed in an orderly way; during it you may
        continue to sign in, transfer your responsibilities, or withdraw the request by contacting
        support.
      </p>
      <p>
        Before deletion you may request a copy of the personal data we hold about you by following
        the data-copy flow in the <Link href={`${base}/help-center/data-copy`}>Help Center</Link>. Requests are
        verified against your account email and fulfilled within 7 days; a pending export pauses
        the deletion window until it is delivered. After deletion we can no longer produce an
        export. Organization-owned business records belong to the organization and survive the
        departure of individual accounts.
      </p>

      <h2>14. Changes to these Terms</h2>
      <p>
        We may update these Terms. Material changes increment the version and you will be asked to
        accept the new version the next time you sign in. Continued use after acceptance constitutes
        agreement.
      </p>

      <h2>15. Governing law</h2>
      <p>
        These Terms are governed by the laws of the Republic of Ghana, and the courts of Ghana have
        exclusive jurisdiction.
      </p>

      <h2>16. General</h2>
      <p>
        If any provision is held unenforceable, the rest remain in force. Our failure to enforce a
        right is not a waiver of it. These Terms, together with the Privacy Policy and your
        subscription, form the entire agreement between us.
      </p>

      <h2>17. Contact</h2>
      <p>
        {LEGAL_META.operator}, {LEGAL_META.address} —{" "}
        <a href={`mailto:${LEGAL_META.supportEmail}`}>{LEGAL_META.supportEmail}</a>.
      </p>

      <LegalNote>
        This document sets out the terms of use of the Platform and does not constitute legal advice.
      </LegalNote>
    </LegalLayout>
  )
}

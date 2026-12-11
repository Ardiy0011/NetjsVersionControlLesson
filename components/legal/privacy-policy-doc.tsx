import { LegalLayout, LegalNote } from "@/components/legal-layout"
import { LEGAL_META, LEGAL_VERSIONS } from "@/lib/legal"

/**
 * The Privacy Policy prose — one copy, two hosts.
 *
 * `app/privacy-policy` renders it standalone (reachable signed-out, linked from
 * the signup and registration forms); `app/apps/privacy-policy` renders it
 * inside the app shell's content area. Everything that differs between the two
 * is the chrome, which LegalLayout owns.
 */
export function PrivacyPolicyDoc({ base = "", embedded = false }: { base?: string; embedded?: boolean }) {
  const { version, effectiveDate } = LEGAL_VERSIONS.privacy
  return (
    <LegalLayout
      title="Privacy Policy"
      version={version}
      effectiveDate={effectiveDate}
      base={base}
      embedded={embedded}
    >
      <p>
        This Policy explains how <strong>{LEGAL_META.operator}</strong> (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;) collects, uses, discloses, and protects personal data when you use{" "}
        <strong>{LEGAL_META.product}</strong> (the &ldquo;Platform&rdquo;). It is written to meet
        our obligations under Ghana&rsquo;s <strong>Data Protection Act, 2012 (Act 843)</strong>.
      </p>

      <h2>1. Who we are (Data Controller)</h2>
      <p>
        {LEGAL_META.operator}, {LEGAL_META.address}, is the data controller for account and
        billing data. Where your employer or organization subscribes to the Platform on your
        behalf, <strong>that organization is the controller</strong> of the data you enter into the
        applications, and we act as a <strong>processor</strong> on its documented instructions.
        Contact us at <a href={`mailto:${LEGAL_META.contactEmail}`}>{LEGAL_META.contactEmail}</a>.
      </p>

      <h2>2. The personal data we collect</h2>
      <ul>
        <li>
          <strong>Account data</strong> — name, username, email address, phone number, and
          (optionally) gender, used to create and secure your account.
        </li>
        <li>
          <strong>Organization data</strong> — the organization you belong to, your role, and
          whether your workspace is personal or a company.
        </li>
        <li>
          <strong>Authentication data</strong> — password hashes (never plaintext), session and
          refresh tokens, and multi-factor settings where enabled.
        </li>
        <li>
          <strong>Subscription &amp; billing data</strong> — the plans you subscribe to, invoices,
          payment references, and payment status.
        </li>
        <li>
          <strong>Technical data</strong> — IP address, browser user-agent, and timestamps, used for
          security, audit, and abuse prevention.
        </li>
        <li>
          <strong>Consent records</strong> — which version of these documents you accepted, and when.
        </li>
      </ul>
      <p>
        We do <strong>not</strong> intentionally collect special categories of personal data, and we
        do not sell your personal data.
      </p>

      <h2>3. Legal basis for processing</h2>
      <ul>
        <li><strong>Contract</strong> — to provide the Platform and the applications you subscribe to.</li>
        <li><strong>Consent</strong> — for optional notifications and where required by Act 843.</li>
        <li><strong>Legal obligation</strong> — tax, accounting, and record-keeping duties.</li>
        <li><strong>Legitimate interest</strong> — securing the Platform and preventing abuse.</li>
      </ul>

      <h2>4. How we use your personal data</h2>
      <ul>
        <li>To authenticate you and keep your session secure.</li>
        <li>To provision access to the applications your organization has subscribed to.</li>
        <li>To generate invoices and record payments.</li>
        <li>To send service messages (renewals, invoices, security notices).</li>
        <li>To investigate security incidents and enforce our Terms.</li>
      </ul>

      <h2>5. Disclosure and sharing</h2>
      <p>We disclose personal data only:</p>
      <ul>
        <li>to the <strong>administrators of your organization</strong>, who can see your membership, role, and app access;</li>
        <li>to service providers (hosting, email delivery, payment processing) under written terms;</li>
        <li>where required by law, or to establish, exercise, or defend a legal claim.</li>
      </ul>

      <h2>6. International transfers</h2>
      <p>
        Where personal data is transferred outside Ghana, we take steps to ensure it remains
        protected to a standard consistent with Act 843, including contractual safeguards with our
        processors.
      </p>

      <h2>7. Data retention</h2>
      <p>
        We keep account data for as long as your account is active. Invoices and payment records are
        retained for the period required by Ghanaian tax and company law. Consent records are kept
        for as long as needed to evidence your acceptance. Security logs are kept for a limited
        period proportionate to their purpose.
      </p>

      <h2>8. Your rights as a data subject</h2>
      <p>Subject to Act 843, you may:</p>
      <ul>
        <li>ask what personal data we hold about you and request a copy;</li>
        <li>have inaccurate data corrected;</li>
        <li>object to processing, or ask us to restrict it;</li>
        <li>request deletion where we have no lawful basis to keep it;</li>
        <li>withdraw consent at any time (this does not affect prior lawful processing).</li>
      </ul>
      <p>
        Where your organization is the controller of application data, please direct those requests
        to your organization&rsquo;s administrator; we will assist them in responding.
      </p>

      <h2>9. Children</h2>
      <p>
        The Platform is a business tool and is not directed at children. We do not knowingly create
        accounts for persons under 18.
      </p>

      <h2>10. Security</h2>
      <p>
        We use encryption in transit, hashed credentials, scoped access tokens, role-based access
        control, and audit logging. No system is perfectly secure — please use a strong, unique
        password and enable multi-factor authentication where offered.
      </p>

      <h2>11. Cookies and local storage</h2>
      <p>
        We use strictly necessary storage only: a session cookie/token to keep you signed in, your
        selected organization, and your interface preferences. We do not use advertising or
        cross-site tracking cookies.
      </p>

      <h2>12. Complaints to the Data Protection Commission</h2>
      <p>
        If you believe we have mishandled your personal data, please contact us first at{" "}
        <a href={`mailto:${LEGAL_META.contactEmail}`}>{LEGAL_META.contactEmail}</a>. You also have
        the right to complain to the{" "}
        <a href={LEGAL_META.regulatorUrl} target="_blank" rel="noopener noreferrer">
          {LEGAL_META.regulator}
        </a>
        .
      </p>

      <h2>13. Changes to this Policy</h2>
      <p>
        We may update this Policy. When we make a material change we will increment its version and
        ask you to accept the new version the next time you sign in.
      </p>

      <h2>14. Contact</h2>
      <p>
        {LEGAL_META.operator}, {LEGAL_META.address} —{" "}
        <a href={`mailto:${LEGAL_META.contactEmail}`}>{LEGAL_META.contactEmail}</a>.
      </p>

      <LegalNote>
        This document is provided for transparency about our data practices and does not constitute
        legal advice.
      </LegalNote>
    </LegalLayout>
  )
}

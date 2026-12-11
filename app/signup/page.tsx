"use client";

import AnimatedInput from "@/components/Animatedinput";
import { Eye, EyeOff, Fingerprint, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styled from "styled-components";
import { passwordPolicyError } from "@/lib/password-policy";
import { savePendingConsent } from "@/lib/consent";
import { resendConfirmation } from "@/lib/email-confirmation";
import { AUTH as AUTH_PROXY, asset } from "@/services/service";

/* Matches the SibaHR login backdrop: the same full-bleed photograph
   (bic_b_generic.jpg — the HR slider's primary frame) behind a glass panel.
   A soft navy scrim keeps the white copy and floating labels legible.

   asset() because CSS url() is not rewritten by Next: under basePath the bare
   "/bic_b_generic.jpg" resolves against the parent site and the backdrop
   silently fails to load in production. */
const Container = styled.div`
  min-height: 100vh;
  background:
    linear-gradient(135deg, rgba(5, 14, 30, 0.82) 0%, rgba(5, 14, 30, 0.6) 55%, rgba(5, 14, 30, 0.74) 100%),
    url("${asset("/bic_b_generic.jpg")}") center / cover no-repeat;
  display: flex;
  flex-direction: column;
  position: relative;
`;

const Header = styled.header`
  display: flex;
  /* Only the sign-in prompt lives here now — keep it pinned right. */
  justify-content: flex-end;
  align-items: flex-start;
  padding: 1rem 1rem 2rem 1rem;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
`;

const SignInSection = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

const SignInText = styled.span`
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.9rem;
`;

/* SibaLegal button scale: h-9 (2.25rem) · px-3.5 · text-sm. */
const SignInButton = styled.button`
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.8);
  height: 2.25rem;
  padding: 0 0.875rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: white;
  }
`;

const MainContent = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  gap: 3rem;
`;

const GlassPanel = styled.div`
  background-color: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 0.625rem;
  padding: 2.5rem 2rem 2rem 2rem;
  width: 100%;
  max-width: 640px;
`;

/* The form is long — pair the fields two per line (single column on phones).
   Row gap stays generous so the floating labels have headroom to rise into. */
const FieldsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 1.75rem;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

const FullRow = styled.div`
  grid-column: 1 / -1;
`;

/* Status accents: coral = alert, emerald = success (design-system tokens).
   Mirrors the login page — the brand leads, the fingerprint reports. */
const BrandMark = styled.div<{ $hasError: boolean; $hasSuccess: boolean }>`
  font-size: 2.75rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1;
  color: ${props =>
    props.$hasError ? '#e0556b' :
    props.$hasSuccess ? '#14a06a' :
    '#ffffff'
  };
  transition: color 0.3s ease;

  span {
    color: ${props =>
      props.$hasError ? '#e0556b' :
      props.$hasSuccess ? '#14a06a' :
      '#16a6e8'
    };
    transition: color 0.3s ease;
  }
`;

const StatusFingerprint = styled.div<{ $hasError: boolean; $hasSuccess: boolean }>`
  display: flex;
  justify-content: center;
  margin-top: 1.25rem;

  svg {
    color: ${props =>
      props.$hasError ? '#e0556b' :
      props.$hasSuccess ? '#14a06a' :
      'rgba(255, 255, 255, 0.28)'
    };
    transition: color 0.3s ease;
  }
`;

/* Agreement row — the legal tick at the foot of the form. Quiet by default so
   it reads as fine print, with the links in the brand blue. */
const AgreementRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  margin-top: 1.25rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.65);

  input {
    margin-top: 0.15rem;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    cursor: pointer;
    accent-color: #16a6e8;
  }

  label {
    cursor: pointer;
  }

  a {
    color: #16a6e8;
    font-weight: 500;

    &:hover {
      text-decoration: underline;
    }
  }
`;

/* Post-signup "check your inbox" panel — replaces the form once the account
   exists, because confirmation now gates sign-in. */
const InboxNotice = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.75rem;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.875rem;
  line-height: 1.6;

  svg {
    color: #16a6e8;
  }

  .lead {
    color: #ffffff;
    font-size: 1rem;
  }

  strong {
    color: #16a6e8;
    font-weight: 600;
    word-break: break-all;
  }

  .actions {
    margin-top: 0.75rem;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .link {
    background: none;
    border: 0;
    padding: 0;
    font-size: 0.8125rem;
    font-weight: 500;
    color: #16a6e8;
    cursor: pointer;

    &:hover:not(:disabled) {
      text-decoration: underline;
    }

    &:disabled {
      color: rgba(255, 255, 255, 0.4);
      cursor: default;
    }
  }

  .note {
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.6);
  }
`;

const GoldRule = styled.hr`
  height: 2px;
  border: 0;
  border-radius: 2px;
  width: 64px;
  margin: 0 auto;
  background-image: linear-gradient(
    90deg,
    transparent,
    #b8943f 18%,
    #e6cf91 50%,
    #b8943f 82%,
    transparent
  );
`;

const FormContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
  width: 100%;
  align-items: center;
  justify-content: center;
`;

const ButtonContainer = styled.div`
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
  width: 100%;
`;

/* Primary — SibaLegal dimensions (h-9 · px-3.5 · text-sm), signature gradient. */
const PrimaryButton = styled.button`
  background-image: linear-gradient(135deg, #0d99f0, #0b7fd0);
  border: none;
  color: #ffffff;
  height: 2.25rem;
  padding: 0 0.875rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.2s ease-out,
    filter 0.2s ease-out;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;

  &:hover:not(:disabled) {
    transform: scale(1.02);
    filter: brightness(1.06);
  }

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &:disabled {
    opacity: 0.3;
    filter: grayscale(100%);
    cursor: not-allowed;
  }
`;

const PasswordField = styled.div<{ $isVisible: boolean }>`
  opacity: ${(props) => (props.$isVisible ? 1 : 0)};
  max-height: ${(props) => (props.$isVisible ? "100px" : "0")};
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform: ${(props) => (props.$isVisible ? "translateY(0)" : "translateY(-20px)")};
`;

const ErrorMessage = styled.div`
  color: #e0556b;
  font-size: 0.85rem;
  margin-top: 0.75rem;
  text-align: center;
`;

const SuccessMessage = styled.div`
  color: #14a06a;
  font-size: 0.85rem;
  margin-top: 0.75rem;
  text-align: center;
`;

const CopyrightText = styled.div`
  position: absolute;
  bottom: 20px;
  left: 20px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  z-index: 3;
  padding: 2px 5px;
  border-radius: 3px;

  @media (max-width: 628px) {
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    bottom: 10px;
    font-size: 11px;
  }
`;

const SibaSpan = styled.span`
  color: #16a6e8;
`;

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  /** Account made — the form gives way to "check your inbox". */
  const [created, setCreated] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNote, setResendNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();
  const currentDate = new Date().getFullYear();

  const showError = (message: string) => {
    setError(message);
    setSuccess("");
    window.setTimeout(() => setError(""), 5000);
  };


  /**
   * Wired to the auth service's signup controller (POST api/User/signup,
   * anonymous, via the BFF proxy). Creates the account plus its provisional
   * personal workspace, then sends the person to the login page to sign in.
   */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName || !email || !username || !password || !confirmPassword) {
      showError("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError("That doesn't look like an email address.");
      return;
    }

    // Mirror the auth service's password policy (12+ chars, mixed character
    // classes) so failures surface before the round-trip.
    const policyError = passwordPolicyError(password);
    if (policyError) {
      showError(policyError);
      return;
    }

    if (password !== confirmPassword) {
      showError("Passwords do not match.");
      return;
    }

    if (!agreed) {
      showError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }

    // The form collects one full-name field; the service wants first/last.
    const [firstName, ...rest] = fullName.trim().split(/\s+/);
    const lastName = rest.join(" ") || "-";

    setIsSubmitting(true);
    try {
      const AUTH = AUTH_PROXY;
      const res = await fetch(`${AUTH}User/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          userName: username.trim(),
          email: email.trim(),
          password,
        }),
      });
      const json = await res.json().catch(() => null);

      if (!json?.state) {
        // ProblemDetails (model-state) vs the service's envelope.
        const errors = json?.errors as Record<string, string[]> | undefined;
        const detail = errors
          ? Object.values(errors).flat().filter(Boolean).join(" ")
          : null;
        showError(detail || json?.message || "We couldn't create your account. Please try again.");
        setIsSubmitting(false);
        return;
      }

      // Signup finishes signed OUT, so the acceptance can't be posted yet —
      // stash it and let the first sign-in record it against the session.
      savePendingConsent(username.trim());

      // Confirmation gates sign-in, so sending them to /login would just be a
      // wall. Tell them to check their inbox instead. The success state also
      // turns the brand mark green.
      setError("");
      setSuccess("Account created.");
      setCreated(true);
    } catch {
      showError("We couldn't reach the server. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleSignIn = () => router.push("/login");

  return (
    <Container>
      {/* No brand mark here — it leads the page as the hero below, and two of
          them read as a repeat. */}
      <Header>
        <SignInSection>
          <SignInText>Already have an account?</SignInText>
          <SignInButton onClick={handleSignIn}>Sign In</SignInButton>
        </SignInSection>
      </Header>

      <MainContent>
        <div className="flex flex-col items-center gap-4">
          <BrandMark className="font-display" $hasError={!!error} $hasSuccess={!!success}>
            Siba<span>Apps</span>
          </BrandMark>
          <div className="text-center">
            <h1 className="font-display mb-3 text-base font-medium tracking-tight text-white/90">
              {created ? "Check your inbox" : "Create your account"}
            </h1>
            <GoldRule />
          </div>
        </div>

        <FormContainer>
          <GlassPanel>
            {created ? (
              /* Confirmation gates sign-in, so the account isn't usable yet —
                 this screen is the next step, not a courtesy. */
              <InboxNotice>
                <MailCheck size={40} strokeWidth={1.25} />
                <p className="lead">
                  We&apos;ve sent a confirmation link to <strong>{email.trim()}</strong>.
                </p>
                <p>
                  Open it to confirm your address, then sign in. You won&apos;t be able to sign in
                  until it&apos;s confirmed.
                </p>
                <div className="actions">
                  <PrimaryButton type="button" onClick={() => router.push("/login")}>
                    Go to sign in
                  </PrimaryButton>
                  <button
                    type="button"
                    className="link"
                    onClick={async () => {
                      if (resending) return;
                      setResending(true);
                      setResendNote("");
                      const r = await resendConfirmation(username.trim());
                      setResending(false);
                      setResendNote(r.error ?? r.message ?? "");
                    }}
                    disabled={resending}
                  >
                    {resending ? "Sending…" : "Didn't get it? Send again"}
                  </button>
                  {resendNote && <p className="note">{resendNote}</p>}
                </div>
              </InboxNotice>
            ) : (
            <form onSubmit={handleRegister}>
              <FieldsGrid>
                <AnimatedInput
                  label="Full Name"
                  type="text"
                  value={fullName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFullName(e.target.value)}
                />

                <AnimatedInput
                  label="Username"
                  type="text"
                  value={username}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)}
                />

                {/* Emails run long — give the address the full row. */}
                <FullRow>
                  <AnimatedInput
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                  />
                </FullRow>

                <PasswordField $isVisible={true}>
                  <AnimatedInput
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                    icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    onIconClick={() => setShowPassword(!showPassword)}
                  />
                </PasswordField>

                <PasswordField $isVisible={true}>
                  <AnimatedInput
                    label="Confirm Password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                    icon={showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    onIconClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  />
                </PasswordField>
              </FieldsGrid>

              {/* Agreement — collected here, at the foot of the form, rather
                  than by an interstitial gate after sign-in. */}
              <AgreementRow>
                <input
                  type="checkbox"
                  id="agree"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                <label htmlFor="agree">
                  I agree to the{" "}
                  {/* next/link, NOT a bare <a>: Next prepends the /sibaapps
                      basePath to Link only, so raw anchors opened
                      mainsite/terms-of-service and 404'd. */}
                  <Link href="/terms-of-service" target="_blank" rel="noreferrer">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy-policy" target="_blank" rel="noreferrer">
                    Privacy Policy
                  </Link>
                  .
                </label>
              </AgreementRow>

              <ButtonContainer>
                <PrimaryButton type="submit" disabled={isSubmitting || !agreed}>
                  {isSubmitting ? "Signing up..." : "Sign Up"}
                </PrimaryButton>
              </ButtonContainer>

              {error && <ErrorMessage>{error}</ErrorMessage>}
              {success && <SuccessMessage>{success}</SuccessMessage>}

              <StatusFingerprint $hasError={!!error} $hasSuccess={!!success}>
                <Fingerprint size={28} strokeWidth={1.25} />
              </StatusFingerprint>
            </form>
            )}
          </GlassPanel>
        </FormContainer>
      </MainContent>

      <CopyrightText>
        © {currentDate} Siba Apps{" "}
        <SibaSpan
          style={{ cursor: "pointer" }}
          onClick={() => window.open("https://bictechnologies.com", "_blank")}
        >
          Siba Technologies
        </SibaSpan>
      </CopyrightText>
    </Container>
  );
}

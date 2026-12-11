"use client"

import type React from "react"
import { useState, useRef } from "react"
import styled from "styled-components"
import { ChevronLeft, Eye, EyeOff, Key, Fingerprint } from "lucide-react"
import Link from "next/link"
import { useFormOperations } from "@/config/FormMethods/UseFormOperations";
import { UseFormReturn } from "react-hook-form";
import { user } from "@sibaui/core";
import { useRouter } from "next/navigation"
import AnimatedInput from "@/components/Animatedinput"
import { passkeySignIn } from "@/lib/webauthn"
import { routeAfterSignIn } from "@/lib/enter-app"
import { settlePendingConsent } from "@/lib/consent"
import { isUnconfirmedEmailError, resendConfirmation } from "@/lib/email-confirmation"
import { ROUTES, asset, navPath } from "@/services/service";



/* Same backdrop as the signup page (which mirrors the SibaHR login): the
   bic_b_generic.jpg photograph full-bleed under a soft navy scrim, glass panel
   on top. The form itself stays a single column.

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
`

const Header = styled.header`
  display: flex;
  /* Way out on the left, way in on the right. */
  justify-content: space-between;
  align-items: flex-start;
  padding: 1rem 1rem 2rem 1rem;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
`

/* The way back to the marketing site. Deliberately TEXT and not a button: the
   page already carries a primary action and a Ghost-Border secondary, and a
   third framed control would read as a third choice of equal weight. The
   chevron drifts left on hover — the motion says "backwards" faster than the
   label does.

   styled(Link), never a bare <a>: Next only prepends the /sibaapps basePath to
   Link and router navigation, so an anchor here would land on the parent site's
   root. */
const BackHomeLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  height: 2.25rem;
  color: rgba(255, 255, 255, 0.55);
  font-size: 0.875rem;
  text-decoration: none;
  transition: color 0.2s ease;

  svg {
    transition: transform 0.2s ease;
  }

  &:hover {
    color: rgba(255, 255, 255, 0.9);
  }

  &:hover svg {
    transform: translateX(-2px);
  }
`



const SignUpSection = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`

const SignUpText = styled.span`
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.9rem;
`

/* Secondary — Ghost Border, fill on hover. SibaLegal button scale:
   h-9 (2.25rem) · px-3.5 · text-sm. */
const SignUpButton = styled.button`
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
`

const MainContent = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  gap: 3rem;
`

/* Status accents: coral = alert, emerald = success (design-system tokens). */

/* The brand leads the page — the Siba Apps wordmark, same mark as the header,
   at hero scale. It carries the auth status: the whole mark (both words) goes
   coral on a failure and emerald on success, in step with the fingerprint that
   sits under the form. */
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
      '#45acf7'
    };
    transition: color 0.3s ease;
  }
`

/* Recovery affordance shown only when sign-in was refused for an unconfirmed
   address — a link-weight action, not a second primary button competing with
   Login. */
const ResendRow = styled.div`
  margin-top: 0.85rem;
  text-align: center;

  button {
    background: none;
    border: 0;
    padding: 0;
    font-size: 0.8125rem;
    font-weight: 500;
    color: #45acf7;
    cursor: pointer;
    transition: color 0.2s ease;

    &:hover:not(:disabled) {
      text-decoration: underline;
    }

    &:disabled {
      color: rgba(255, 255, 255, 0.4);
      cursor: default;
    }
  }

  p {
    margin-top: 0.5rem;
    font-size: 0.75rem;
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.6);
  }
`

/* The fingerprint, demoted to a quiet status glyph under the form. Idle it is
   barely there; it lights coral / emerald with the alert text above it. */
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
`

/* Glassmorphism — the form floats on the navy canvas via blur, not elevation. */
const GlassPanel = styled.div`
  background-color: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 0.625rem;
  padding: 2.5rem 2rem 2rem 2rem;
  width: 100%;
`

/* Signature-blue rule under the brand mark — mirrors the landing motif
   (the marketing site leads with blue, not gold). */
const SignatureRule = styled.hr`
  height: 2px;
  border: 0;
  border-radius: 2px;
  width: 64px;
  margin: 0 auto;
  background-image: linear-gradient(90deg, transparent, #0d99f0 18%, #45acf7 50%, #0d99f0 82%, transparent);
`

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
`
const SibaSpan = styled.span`
  color: #45acf7;
`

const FormContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
  width: 100%;
  max-width: 400px;
`

const ButtonContainer = styled.div`
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
  width: 100%;
`

/* Primary — signature gradient, 1.02x hover + brighten, 0.98x press,
   30% opacity + grayscale when disabled. Text is always white on gradient.
   Dimensions follow the SibaLegal standard: h-9 (2.25rem) · px-3.5 · text-sm. */
const LoginButton = styled.button`
  background-image: linear-gradient(135deg, #0d99f0, #0b7fd0);
  border: none;
  color: #ffffff;
  height: 2.25rem;
  padding: 0 0.875rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s ease-out, filter 0.2s ease-out;
  flex: 1;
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
`

/* Secondary — Ghost Border on the navy; fills to 10% on hover.
   Same SibaLegal scale as the primary: h-9 · px-3.5 · text-sm. */
const PasskeyButton = styled.button<{ $isVisible: boolean }>`
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.8);
  height: 2.25rem;
  padding: 0 0.875rem;
  border-radius: 0.625rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  opacity: ${(props) => (props.$isVisible ? 1 : 0)};
  transform: ${(props) => (props.$isVisible ? "translateY(0)" : "translateY(-10px)")};
  flex: 1;
  white-space: nowrap;

  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.1);
    color: white;
  }

  &:disabled {
    opacity: 0.3;
    filter: grayscale(100%);
    cursor: not-allowed;
  }
`

const PasswordField = styled.div<{ $isVisible: boolean }>`
  opacity: ${(props) => (props.$isVisible ? 1 : 0)};
  max-height: ${(props) => (props.$isVisible ? "100px" : "0")};
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform: ${(props) => (props.$isVisible ? "translateY(0)" : "translateY(-20px)")};
`

const OtpContainer = styled.div<{ $isVisible: boolean }>`
  opacity: ${(props) => (props.$isVisible ? 1 : 0)};
  max-height: ${(props) => (props.$isVisible ? "300px" : "0")};
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform: ${(props) => (props.$isVisible ? "translateY(0)" : "translateY(-20px)")};
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  width: 100%;
`

const OtpTitle = styled.h2`
  color: rgba(255, 255, 255, 0.9);
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  text-align: center;
`

const OtpDescription = styled.p`
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.9rem;
  text-align: center;
  margin-bottom: 1rem;
`

const OtpInputsContainer = styled.div`
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  margin-bottom: 1.5rem;
`

const OtpInput = styled.input`
  width: 45px;
  height: 45px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 0.625rem;
  background: rgba(255, 255, 255, 0.06);
  color: white;
  font-size: 1.2rem;
  font-weight: 600;
  text-align: center;
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: #0d99f0;
    background: rgba(255, 255, 255, 0.12);
  }

  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  &[type=number] {
    appearance: textfield;
    -moz-appearance: textfield;
  }
`

const TwoFactorSetupLink = styled.button`
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.85rem;
  cursor: pointer;
  text-decoration: underline;
  margin-top: 1rem;
  transition: color 0.2s ease;

  &:hover {
    color: rgba(255, 255, 255, 0.9);
  }
`

const ErrorMessage = styled.div`
  color: #e0556b;
  font-size: 0.85rem;
  margin-top: 0.75rem;
  text-align: center;
`

const SuccessMessage = styled.div`
  color: #14a06a;
  font-size: 0.85rem;
  margin-top: 0.75rem;
  text-align: center;
`


export default function LoginPage() {
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const currentDate = new Date().getFullYear()
  const [showOtp, setShowOtp] = useState<boolean>(false)
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', ''])
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [success, setSuccess] = useState<string>('')
  /** The sign-in was refused because the address isn't confirmed yet. */
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendNote, setResendNote] = useState('')
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const router = useRouter()

  const formOperations = useFormOperations({ username: "", password: "", remember: false });
  const form = formOperations.form as UseFormReturn<{ username: string; password: string; remember: boolean }>;
  // Login goes through the BFF (/api/auth/login) — no client-side token store.
  // MFA is enforced by the BFF: it answers `mfaRequired` (no cookies set) until
  // a valid authenticator code accompanies the credentials. Passkey sign-in
  // does the WebAuthn ceremony client-side and completes via /api/auth/passkey.

  const showError = (message: string) => {
    setError(message)
    setTimeout(() => setError(''), 5000)
  }

  const showSuccess = (message: string) => {
    setSuccess(message)
    setTimeout(() => setSuccess(''), 5000)
  }

  /**
   * Where a fresh session should land: the page they signed out of if that was
   * recent, else straight into the app for individuals; the org picker only when
   * registered organizations exist. The username is what lets the resume check
   * confirm the remembered page belongs to whoever just signed in.
   */
  const enterApp = async (userName?: string | null) => {
    // The agreement ticked on the signup form can only be RECORDED against a
    // session — this is the first moment there is one. No-ops for everyone else.
    await settlePendingConsent(userName);
    const returnUrl = new URLSearchParams(window.location.search).get("returnUrl");
    const dest = await routeAfterSignIn(returnUrl);
    window.location.assign(navPath(dest));
  };

  /**
   * Login goes through the BFF (`/api/auth/login`), which exchanges the
   * credentials and stores the token pair in httpOnly cookies. The browser never
   * receives a token — so nothing is written to sessionStorage here, and the old
   * `.sibapps.com` cookie (which localhost silently dropped anyway) is gone.
   * Only the non-sensitive user record is kept client-side, for rendering.
   *
   * When the account has MFA enabled the BFF answers `mfaRequired` WITHOUT
   * setting cookies; we reveal the code step and re-submit with the code.
   */
  /** Mail a fresh confirmation link to whoever they just tried to sign in as. */
  const handleResendConfirmation = async () => {
    const account = form.getValues("username")?.trim()
    if (!account || resending) return
    setResending(true)
    setResendNote('')
    const r = await resendConfirmation(account)
    setResending(false)
    setResendNote(r.error ?? r.message ?? '')
  }

  const handleLogin = async (e: React.FormEvent, code?: string) => {
    e.preventDefault();
    // A fresh attempt — drop the previous refusal's resend affordance.
    setUnconfirmed(false);
    setResendNote('');

    await form.handleSubmit(
      async (data) => {
        setIsAuthenticating(true);
        try {
          // The basePath prefix is REQUIRED: the app is served from /sibaapps and
          // Next does NOT auto-prefix plain fetch(), so a bare "/api/auth/login"
          // resolves to the site root and 404s — the BFF (and therefore
          // account/login) is never reached.
          const res = await fetch(ROUTES.login, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: data.username,
              password: data.password,
              ...(code ? { code } : {}),
            }),
          });
          const json = await res.json().catch(() => null);

          if (json?.state && json?.data?.mfaRequired) {
            // Password accepted — now the authenticator code.
            setShowOtp(true);
            setOtp(['', '', '', '', '', '']);
            setIsAuthenticating(false);
            setTimeout(() => otpRefs.current[0]?.focus(), 50);
            return;
          }

          if (json?.state && json?.data?.user) {
            user.setUser(json.data.user);
            setIsAuthenticating(false);
            showSuccess("Login successful");
            return enterApp(json.data.user.userName);
          }

          if (json?.data?.mfaRequired) {
            // Wrong code — stay on the code step and let them retry.
            setOtp(['', '', '', '', '', '']);
            setTimeout(() => otpRefs.current[0]?.focus(), 50);
          }
          // "Confirm your email" is a refusal they can act on — offer the
          // resend rather than leaving them staring at a dead end.
          if (isUnconfirmedEmailError(json?.message)) setUnconfirmed(true);
          showError(json?.message ?? "System error");
          return setIsAuthenticating(false);
        } catch {
          showError("We couldn't reach the server. Please try again.");
          return setIsAuthenticating(false);
        }
      },
      (errors) => {
        console.error("Form validation errors:", errors);
        showError("please fill required inputs");
        return setIsAuthenticating(false);
      }
    )();
    setIsAuthenticating(false);
  };

  /**
   * Passkey sign-in — the WebAuthn ceremony against the auth service, completed
   * through the BFF (`/api/auth/passkey`) so the token pair stays in httpOnly
   * cookies exactly like password login.
   */
  const handlePasskeySignIn = async () => {
    const username = form.getValues("username");
    if (!username) {
      showError('Enter your username first, then use your passkey.')
      return
    }

    setIsAuthenticating(true)
    setError('')

    const result = await passkeySignIn(username)
    if (result.user) {
      // The BFF returns the auth service's user record; the store's User type
      // is wider than what we need for rendering.
      user.setUser(result.user as Parameters<typeof user.setUser>[0])
      showSuccess('Passkey sign-in successful!')
      setIsAuthenticating(false)
      enterApp((result.user as { userName?: string }).userName)
      return
    }
    showError(result.error ?? 'Passkey sign-in failed. Please try again.')
    setIsAuthenticating(false)
  }

  const handleOtpChange = (value: string, index: number) => {
    if (!/^\d$/.test(value) && value !== '') return

    const updatedOtp = [...otp]
    updatedOtp[index] = value
    setOtp(updatedOtp)

    if (value !== '' && index < otp.length - 1) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'Backspace') {
      const updatedOtp = [...otp]
      updatedOtp[index] = ''
      setOtp(updatedOtp)

      if (index > 0) {
        otpRefs.current[index - 1]?.focus()
      }
    }
  }

  /**
   * MFA code submitted — same BFF login call, now carrying the code. The BFF
   * verifies it with the auth service before any cookie is set.
   */
  const handleOtpSubmit = async (e: React.FormEvent) => {
    const code = otp.join('')
    if (code.length !== 6) {
      showError('Enter the 6-digit code from your authenticator app.')
      return
    }
    await handleLogin(e, code)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (showOtp) {
      void handleOtpSubmit(e)
    } else {
      void handleLogin(e)
    }
  }

  const handleSignUp = () => {
    router.push('/signup')
  }

  return (
    <Container>
      {/* No brand mark here — it leads the page as the hero below, and two of
          them read as a repeat. */}
      <Header>
        <BackHomeLink href="/">
          <ChevronLeft size={15} />
          Back to home
        </BackHomeLink>

        <SignUpSection>
          <SignUpText>Not a member?</SignUpText>
          <SignUpButton onClick={handleSignUp}>Sign Up</SignUpButton>
        </SignUpSection>
      </Header>

      <MainContent>
        <div className="flex flex-col items-center gap-4">
          <BrandMark className="font-display" $hasError={!!error} $hasSuccess={!!success}>
            Siba<span>Apps</span>
          </BrandMark>
          <div className="text-center">
            <h1 className="font-display mb-3 text-base font-medium tracking-tight text-white/90">
              Sign in to your account
            </h1>
            <SignatureRule />
          </div>
        </div>

        <FormContainer>
          <GlassPanel>
          <form onSubmit={handleSubmit}>
            <AnimatedInput
                label="Username"
                type="text"
                {...form.register("username", { required: "Username is required" })}
             />

            <PasswordField $isVisible={!showOtp}>
              <AnimatedInput
                label="Password"
                type={showPassword ? "text" : "password"}
                {...form.register("password", { required: "Password is required" })}
                icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                onIconClick={() => setShowPassword(!showPassword)}
              />
            </PasswordField>

            {/* Two-factor step — revealed when the BFF answers mfaRequired. */}
            <OtpContainer $isVisible={showOtp}>
              <OtpTitle>Two-factor code</OtpTitle>
              <OtpDescription>
                Enter the 6-digit code from your authenticator app
              </OtpDescription>
              <OtpInputsContainer>
                {otp.map((digit, index) => (
                  <OtpInput
                    key={index}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(e.target.value, index)}
                    onKeyDown={(e) => handleOtpKeyDown(e, index)}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                  />
                ))}
              </OtpInputsContainer>
            </OtpContainer>

            <ButtonContainer>
              <LoginButton type="submit" disabled={isAuthenticating}>
                {isAuthenticating ? "Authenticating..." : showOtp ? "Verify code" : "Login"}
              </LoginButton>
              {!showOtp && (
                <PasskeyButton
                  type="button"
                  onClick={handlePasskeySignIn}
                  $isVisible={true}
                  disabled={isAuthenticating}
                >
                  <Key size={16} />
                  Use Passkey
                </PasskeyButton>
              )}
            </ButtonContainer>
          </form>

          {showOtp && (
            <TwoFactorSetupLink
              type="button"
              onClick={() => {
                setShowOtp(false)
                setOtp(['', '', '', '', '', ''])
              }}
            >
              Back to password sign-in
            </TwoFactorSetupLink>
          )}

          {error && <ErrorMessage>{error}</ErrorMessage>}
          {success && <SuccessMessage>{success}</SuccessMessage>}

          {/* An unconfirmed address is a refusal the user can fix from here. */}
          {unconfirmed && (
            <ResendRow>
              <button type="button" onClick={handleResendConfirmation} disabled={resending}>
                {resending ? "Sending…" : "Resend confirmation email"}
              </button>
              {resendNote && <p>{resendNote}</p>}
            </ResendRow>
          )}

          <StatusFingerprint $hasError={!!error} $hasSuccess={!!success}>
            <Fingerprint size={28} strokeWidth={1.25} />
          </StatusFingerprint>
          </GlassPanel>
        </FormContainer>
      </MainContent>

      {/* Two-factor ENROLMENT (QR + toggle) lives in Account → Security once
          signed in; the login page only verifies. */}

      <CopyrightText>
        © {currentDate} Siba Apps <SibaSpan style={{cursor: 'pointer'}} onClick={() => window.open('https://bictechnologies.com', '_blank')}>Siba Technologies</SibaSpan>
      </CopyrightText>
    </Container>
  )
}

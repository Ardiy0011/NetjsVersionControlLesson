"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, Building2, Eye, EyeOff, Loader2, MailCheck, UserRound } from "lucide-react";
import { user as userStore, storage } from "@sibaui/core";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCompany, switchOrganization } from "@/lib/organizations";
import { passwordPolicyError } from "@/lib/password-policy";
import { routeAfterSignIn } from "@/lib/enter-app";
import { savePendingConsent, settlePendingConsent } from "@/lib/consent";
import { isUnconfirmedEmailError, resendConfirmation } from "@/lib/email-confirmation";
import { ROUTES, navPath } from "@/services/service";
import { AUTH as AUTH_PROXY } from "@/services/service";

const AUTH = () => AUTH_PROXY;

/**
 * Registration — fully wired to the Siba Apps auth service:
 *
 *   1. POST api/User/signup            — creates the account (+ provisional
 *      personal workspace) through the anonymous signup endpoint.
 *   2. POST /api/auth/login (BFF)      — signs straight in; tokens land in
 *      httpOnly cookies, never in the browser.
 *   3. POST api/organization/onboarding/company — appends the organization
 *      details to the provisional workspace and upgrades it to a full Company
 *      registration (the auth service flips its type in place).
 *   4. Switch the session into the organization and land on the congrats page.
 *
 * Individuals can skip step 3 and register an organization later.
 */
export default function RegisterPage() {
  const [orgName, setOrgName] = useState("");
  const [orgEmail, setOrgEmail] = useState("");
  const [orgPhone, setOrgPhone] = useState("");
  const [orgCountry, setOrgCountry] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [asIndividual, setAsIndividual] = useState(false);
  const [agreed, setAgreed] = useState(false);
  /** Account created but unconfirmed — the form gives way to the inbox step. */
  const [created, setCreated] = useState(false);
  const [pendingOrgName, setPendingOrgName] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNote, setResendNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const validate = (): string | null => {
    if (!firstName.trim() || !lastName.trim()) return "Enter your first and last name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) return "Enter a valid email address.";
    // The auth service enforces 12+ chars with mixed character classes.
    const policyError = passwordPolicyError(password);
    if (policyError) return policyError;
    if (password !== confirmPassword) return "The passwords don't match.";
    if (!asIndividual && !orgName.trim()) return "Give your organisation a name (or continue as an individual).";
    if (!agreed) return "Please accept the Terms of Service and Privacy Policy to continue.";
    return null;
  };

  const extractError = (json: unknown): string | null => {
    if (!json || typeof json !== "object") return null;
    const j = json as Record<string, unknown>;
    if (typeof j.message === "string" && j.message) return j.message;
    const errors = j.errors as Record<string, string[]> | undefined;
    if (errors) {
      const msgs = Object.values(errors).flat().filter(Boolean);
      if (msgs.length) return msgs.join(" ");
    }
    return null;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validate();
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setBusy(true);

    try {
      // 1 · Create the account (auth service signup controller).
      setPhase("Creating your account…");
      const signupRes = await fetch(`${AUTH()}User/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          userName: adminEmail.trim(),
          email: adminEmail.trim(),
          password,
          phoneNumber: adminPhone.replace(/\D/g, "").length >= 10 ? adminPhone.replace(/\D/g, "") : undefined,
        }),
      });
      const signupJson = await signupRes.json().catch(() => null);
      if (!signupJson?.state) {
        setError(extractError(signupJson) ?? "We couldn't create your account. Please try again.");
        setBusy(false);
        setPhase(null);
        return;
      }

      // 2 · Sign straight in through the BFF (httpOnly cookies).
      setPhase("Signing you in…");
      const loginRes = await fetch(ROUTES.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: adminEmail.trim(), password }),
      });
      const loginJson = await loginRes.json().catch(() => null);
      if (!loginJson?.state) {
        // Expected for every new account now that confirmation gates sign-in:
        // there is no session yet, so nothing further in this flow can run.
        // Show the inbox step instead of bouncing them to a login they'd fail.
        if (isUnconfirmedEmailError(loginJson?.message)) {
          // Organisation details can't be saved without a session — they finish
          // that inside the portal (/apps/register-organization) once confirmed.
          setPendingOrgName(asIndividual ? null : orgName.trim());
          setCreated(true);
          setBusy(false);
          setPhase(null);
          return;
        }
        // Any other refusal — the account exists, let them sort it out at login.
        window.location.assign(navPath("/login"));
        return;
      }
      if (loginJson?.data?.user) userStore.setUser(loginJson.data.user);

      // The tick above is now recordable — there's a session. Non-blocking:
      // a failure re-queues for the next sign-in.
      savePendingConsent(adminEmail.trim());
      await settlePendingConsent(adminEmail.trim());

      // 3 · Individuals are done — straight into the portal (the org picker is
      //     only for people with registered organizations).
      if (asIndividual) {
        // A brand-new username can never match a remembered page, so this
        // deliberately won't resume someone else's session on a shared browser.
        window.location.assign(navPath(await routeAfterSignIn(null)));
        return;
      }

      // 4 · Upgrade the provisional workspace with the organisation details.
      setPhase("Registering your organisation…");
      const { organizationId, error: orgErr } = await createCompany({
        name: orgName.trim(),
        email: orgEmail || undefined,
        phoneNumber: orgPhone || undefined,
        countryName: orgCountry || undefined,
      });
      if (orgErr || !organizationId) {
        // Account is live; org registration can be retried inside the portal.
        window.location.assign(navPath("/apps/register-organization"));
        return;
      }

      // 5 · Scope the session to the organisation and celebrate.
      setPhase("Almost there…");
      await switchOrganization(organizationId);
      storage.setJsonSession("ouid", { organizationId, organizationName: orgName.trim() });
      window.location.assign(navPath("/apps/register-organization/success"));
    } catch {
      setError("We couldn't reach the server. Please try again.");
      setBusy(false);
      setPhase(null);
    }
  };

  return (
    <div className="navy-canvas flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-5">
        <Link href="/" className="font-display flex items-center gap-1.5">
          <span className="text-2xl font-semibold tracking-tight text-white">Siba</span>
          <span className="text-2xl font-semibold tracking-tight text-[#45acf7]">Apps</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-white/70">Already have an account?</span>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-white/15 bg-transparent text-white/85 hover:bg-white/10 hover:text-white"
          >
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12">
        {created ? (
          /* Account exists but is unconfirmed, so there's no session — nothing
             further in the registration flow can run until they confirm. */
          <div className="glass-navy w-full max-w-md p-8 text-center">
            <MailCheck className="mx-auto mb-4 size-10 text-[#45acf7]" strokeWidth={1.25} />
            <h1 className="font-display mb-2 text-xl font-semibold tracking-tight text-white">
              Check your inbox
            </h1>
            <p className="text-sm leading-relaxed text-white/70">
              We&apos;ve sent a confirmation link to{" "}
              <strong className="font-semibold break-all text-[#45acf7]">{adminEmail.trim()}</strong>
              . Confirm your address, then sign in — you won&apos;t be able to sign in until you do.
            </p>
            {pendingOrgName && (
              <p className="mt-4 rounded-md bg-white/5 p-3 text-xs leading-relaxed text-white/60">
                Your account is created. Registering{" "}
                <strong className="font-semibold text-white/85">{pendingOrgName}</strong> needs a
                signed-in session, so finish that from the portal once you&apos;ve confirmed — it
                takes a moment and nothing is lost.
              </p>
            )}
            <div className="mt-6 flex flex-col items-center gap-3">
              <Button asChild className="btn-siba-primary border-0">
                <Link href="/login">Go to sign in</Link>
              </Button>
              <button
                type="button"
                disabled={resending}
                onClick={async () => {
                  if (resending) return;
                  setResending(true);
                  setResendNote("");
                  const r = await resendConfirmation(adminEmail.trim());
                  setResending(false);
                  setResendNote(r.error ?? r.message ?? "");
                }}
                className="text-[13px] font-medium text-[#45acf7] hover:underline disabled:text-white/40 disabled:no-underline"
              >
                {resending ? "Sending…" : "Didn't get it? Send again"}
              </button>
              {resendNote && <p className="text-xs leading-relaxed text-white/60">{resendNote}</p>}
            </div>
          </div>
        ) : (
        <div className="w-full max-w-3xl">
          <div className="mb-6 text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
              {asIndividual ? "Create your account" : "Register your organisation"}
            </h1>
            <p className="mt-2 text-sm text-white/60">
              {asIndividual
                ? "Just you for now — you can register an organisation any time later."
                : "Your organisation and your owner account, set up in one go."}
            </p>
          </div>

          <form onSubmit={handleRegister} className="glass-navy p-6 sm:p-8">
            <div className={asIndividual ? "" : "grid gap-8 md:grid-cols-2"}>
              {/* Organisation details */}
              {!asIndividual && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                    <Building2 className="size-4 text-[#45acf7]" />
                    <h2 className="text-sm font-semibold text-white">Organisation details</h2>
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-sm font-medium text-white/80">
                      Name <span className="text-[#e0556b]">*</span>
                    </Label>
                    <Input
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Acme Ltd"
                      className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-sm font-medium text-white/80">Email</Label>
                    <Input
                      value={orgEmail}
                      onChange={(e) => setOrgEmail(e.target.value)}
                      placeholder="billing@acme.com"
                      className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-sm font-medium text-white/80">Phone</Label>
                    <Input
                      value={orgPhone}
                      onChange={(e) => setOrgPhone(e.target.value)}
                      placeholder="+233 …"
                      className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-sm font-medium text-white/80">Country</Label>
                    <Input
                      value={orgCountry}
                      onChange={(e) => setOrgCountry(e.target.value)}
                      placeholder="Ghana"
                      className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                    />
                  </div>
                </div>
              )}

              {/* Owner account */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                  <UserRound className="size-4 text-[#45acf7]" />
                  <h2 className="text-sm font-semibold text-white">
                    {asIndividual ? "Your account" : "Owner account"}
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="mb-1.5 block text-sm font-medium text-white/80">
                      First name <span className="text-[#e0556b]">*</span>
                    </Label>
                    <Input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Ada"
                      className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-sm font-medium text-white/80">
                      Last name <span className="text-[#e0556b]">*</span>
                    </Label>
                    <Input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Lovelace"
                      className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                    />
                  </div>
                </div>
                <div>
                  <Label className="mb-1.5 block text-sm font-medium text-white/80">
                    Email <span className="text-[#e0556b]">*</span>
                  </Label>
                  <Input
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="you@acme.com — this becomes your username"
                    className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                  />
                </div>
                <div>
                  <Label className="mb-1.5 block text-sm font-medium text-white/80">Phone</Label>
                  <Input
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    placeholder="024 000 0000"
                    className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                  />
                </div>
                <div>
                  <Label className="mb-1.5 block text-sm font-medium text-white/80">
                    Password <span className="text-[#e0556b]">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="border-white/15 bg-white/5 pr-10 text-white placeholder:text-white/35"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-white/50 hover:text-white/80"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label className="mb-1.5 block text-sm font-medium text-white/80">
                    Confirm password <span className="text-[#e0556b]">*</span>
                  </Label>
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    className="border-white/15 bg-white/5 text-white placeholder:text-white/35"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-5 flex items-start gap-2 rounded-md bg-[#e0556b]/15 p-3 text-xs text-[#ff9fb0]">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Agreement — collected here, at the foot of the form, rather than
                by an interstitial gate after sign-in. */}
            <label className="mt-6 flex cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-white/65">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#45acf7]"
              />
              <span>
                I agree to the{" "}
                <Link
                  href="/terms-of-service"
                  target="_blank"
                  className="font-medium text-[#45acf7] hover:underline"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  className="font-medium text-[#45acf7] hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => setAsIndividual((v) => !v)}
                className="text-xs text-white/60 underline-offset-2 hover:text-white hover:underline"
              >
                {asIndividual
                  ? "Registering for a company? Add organisation details"
                  : "Just you? Continue as an individual instead"}
              </button>
              {/* SibaLegal scale: the shadcn default h-9 with standard padding. */}
              <Button type="submit" disabled={busy || !agreed} className="btn-siba-primary border-0">
                {busy ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    {phase ?? "Working…"}
                  </span>
                ) : asIndividual ? (
                  "Create account"
                ) : (
                  "Register organisation"
                )}
              </Button>
            </div>
          </form>

          <p className="mt-4 text-center text-xs text-white/45">
            <Link href="/" className="hover:text-white/70">
              ← Back to Siba Apps home
            </Link>
          </p>
        </div>
        )}
      </main>
    </div>
  );
}

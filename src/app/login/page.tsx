"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { homePathFor } from "@/config/nav";
import { SITE_CONFIG } from "@/config/site";
import { useLogin, useMe } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { cn } from "@/lib/utils";
import { validateLogin, type LoginField, type LoginFieldErrors } from "@/lib/validation/login";

const FIELD_ERROR_CLASS = "mt-1.5 text-[12.5px] text-[var(--l-bad)]";

export default function LoginPage() {
  const router = useRouter();
  const meQuery = useMe();
  const loginMutation = useLogin();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);

  // Already have a valid session (e.g. followed a bookmark) — skip the form.
  useEffect(() => {
    if (meQuery.data?.user) {
      router.replace(homePathFor(meQuery.data.user.role));
    }
  }, [meQuery.data, router]);

  useEffect(() => {
    if (retryAfter === null || retryAfter <= 0) return;
    const timer = setTimeout(() => setRetryAfter((seconds) => (seconds ? seconds - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [retryAfter]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateLogin({ identifier, password });
    setError(null);
    setNotice(null);
    if (!result.success) {
      setFieldErrors(result.errors);
      return;
    }
    setFieldErrors({});

    try {
      const response = await loginMutation.mutateAsync(result.data);
      router.push(homePathFor(response.user.role));
    } catch (err) {
      if (err instanceof AuthApiError) {
        if (err.status === 503) {
          // AD outage — transient, not a credentials problem, don't scare the user.
          setNotice(err.message);
        } else if (err.status === 429) {
          setError(err.message);
          setRetryAfter(err.retryAfterSeconds ?? 60);
        } else {
          setError(err.message);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  }

  const isLocked = retryAfter !== null && retryAfter > 0;
  const isSubmitting = loginMutation.isPending;

  /** Clears a field's message as soon as the user edits it. */
  function clearFieldError(field: LoginField) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  return (
    <div className="login-scope flex min-h-svh flex-col items-center justify-center bg-[var(--l-bg)] px-6 py-12 font-sans">
      <div className="w-full max-w-[440px]">
        <div className="rounded-[20px] border border-[var(--l-line)] bg-[var(--l-surface)] px-[22px] pt-[30px] pb-[22px] shadow-[var(--l-card-shadow)] min-[620px]:px-10 min-[620px]:pt-10 min-[620px]:pb-[30px]">
          <div className="flex flex-col items-center text-center">
            <span className="flex size-[72px] items-center justify-center rounded-[18px] border border-[var(--l-line)] bg-[var(--l-surface)]">
              <svg
                aria-hidden
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#F26B1D"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M3.5 12h4l1.75-3.5 3 7 2-5 1.25 1.5h5" />
              </svg>
            </span>
            <h1 className="mt-5 text-[26px] leading-tight font-bold tracking-[-0.02em] text-[var(--l-text)]">
              {SITE_CONFIG.name}
            </h1>
            <p className="mt-1.5 mb-7 text-[15px] text-[var(--l-muted)]">Sign in to the operations workspace</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-[18px]" noValidate>
            {error && (
              <Alert
                variant="destructive"
                className="rounded-[10px] border-0 bg-[var(--l-bad-soft)] px-3 py-2.5 text-[13px] text-[var(--l-bad)] *:data-[slot=alert-description]:text-[var(--l-bad)]"
              >
                <AlertDescription className="text-[13px] text-[var(--l-bad)]">{error}</AlertDescription>
              </Alert>
            )}

            {notice && (
              <Alert
                role="status"
                className="rounded-[10px] border-status-pending/30 bg-status-pending/10 px-3 py-2.5 text-[13px] text-[var(--l-text-2)] *:[svg]:text-status-pending"
              >
                <AlertTriangle />
                <AlertDescription className="text-[13px] text-[var(--l-text-2)]">{notice}</AlertDescription>
              </Alert>
            )}

            <div>
              <Label htmlFor="identifier" className="mb-[7px] text-[13px] font-semibold text-[var(--l-text-2)]" required>
                Username or email
              </Label>
              <Input
                id="identifier"
                autoComplete="username"
                spellCheck={false}
                autoFocus
                placeholder="name@coopbankoromiasc.com"
                className="login-input"
                aria-invalid={Boolean(fieldErrors.identifier) || undefined}
                aria-describedby={fieldErrors.identifier ? "identifier-error" : undefined}
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  clearFieldError("identifier");
                }}
              />
              {fieldErrors.identifier && (
                <p id="identifier-error" className={FIELD_ERROR_CLASS}>
                  {fieldErrors.identifier}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="password" className="mb-[7px] text-[13px] font-semibold text-[var(--l-text-2)]" required>
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="login-input pr-12"
                  aria-invalid={Boolean(fieldErrors.password) || undefined}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearFieldError("password");
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={cn(
                    "absolute top-1/2 right-[5px] size-9 -translate-y-1/2 rounded-[9px] hover:bg-[var(--l-surface-2)] focus-visible:border-transparent focus-visible:ring-[var(--l-primary-soft)] active:not-aria-[haspopup]:-translate-y-1/2",
                    showPassword
                      ? "text-[var(--l-primary-strong)] hover:text-[var(--l-primary-strong)]"
                      : "text-[var(--l-muted)] hover:text-[var(--l-muted)]",
                  )}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                </Button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className={FIELD_ERROR_CLASS}>
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="h-12 w-full gap-2 rounded-[12px] bg-[var(--l-primary)] text-[15px] font-bold hover:bg-[var(--l-primary)] hover:brightness-95 focus-visible:border-transparent focus-visible:ring-[var(--l-primary-soft)] disabled:opacity-70"
              disabled={isSubmitting || isLocked}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Signing in…
                </>
              ) : isLocked ? (
                `Try again in ${retryAfter}s`
              ) : (
                "Sign in"
              )}
            </Button>

            <p className="border-t border-[var(--l-line-soft)] pt-[18px] text-center text-[13px] text-[var(--l-muted)]">
              Not seeing your account? Ask an administrator to pre-approve your email before signing in.
            </p>
          </form>
        </div>

        <div className="mt-7 space-y-1 text-center text-xs text-[var(--l-muted)]">
          <p>
            Powered by <span className="font-semibold text-[var(--l-primary-strong)]">DX Valley</span>
          </p>
          <p>&copy; {new Date().getFullYear()} Cooperative Bank of Oromia. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}

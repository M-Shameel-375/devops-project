"use client";

import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AuthAlert } from "@/components/shared/auth-alert";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/hard-navigate";

/** These are safe to show. Anything else stays generic, so this page doesn't reveal who has an account. */
const VISIBLE_ERRORS = new Set(["account_locked", "account_suspended", "rate_limited", "unavailable", "not_admin"]);

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password, remember: false, scope: "admin" }),
      });

      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as { code?: string; message?: string } | null;
        setLoading(false);
        setError(result?.code && VISIBLE_ERRORS.has(result.code) && result.message ? result.message : "Incorrect email or password.");
        return;
      }

      const session = await fetch("/api/admin/session", { cache: "no-store" });
      if (!session.ok) {
        await createClient("admin").auth.signOut({ scope: "local" });
        setLoading(false);
        setError("This account doesn't have administrator access.");
        return;
      }

      hardNavigate(window.location.pathname);
    } catch (signInError) {
      setLoading(false);
      setError(authErrorMessage(signInError, "We couldn't sign you in. Please try again."));
    }
  }

  return (
    <main className="relative grid min-h-svh place-items-center bg-(--bg) px-4 py-10 text-(--text)">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--line-strong)_1px,transparent_1px)] bg-size-[30px_30px] opacity-30"
      />

      <section className="relative w-full max-w-md animate-in rounded-xl border border-(--line) bg-(--surface) p-6 shadow-(--shadow-lg) duration-300 fade-in slide-in-from-bottom-1 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <Link aria-label="Skill-Verse home" className="rounded-lg" href="/">
            <Brand />
          </Link>
          <span className="grid size-9 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
            <ShieldCheck size={18} />
          </span>
        </div>

        <h1 className="mt-6 font-heading text-[1.6rem] leading-tight font-semibold tracking-[-0.02em]">Admin sign in</h1>
        <p className="mt-1 text-base text-(--text-muted)">This area is for Skill-Verse administrators only.</p>

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          {error && <AuthAlert message={error} tone="error" />}

          <div className="grid gap-1.5">
            <Label className="text-sm font-semibold" htmlFor="admin-email">
              Email address
            </Label>
            <Input
              autoComplete="username"
              id="admin-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
              required
              type="email"
              value={email}
            />
          </div>

          <div className="grid gap-1.5">
            <Label className="text-sm font-semibold" htmlFor="admin-password">
              Password
            </Label>
            <div className="relative">
              <Input
                autoComplete="current-password"
                className="pr-11"
                id="admin-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <Button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1.5 right-1.5"
                onClick={() => setShowPassword((value) => !value)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
            </div>
          </div>

          <Button className="h-11" disabled={loading} type="submit">
            {loading ? (
              <>
                <Spinner /> Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
      </section>
    </main>
  );
}

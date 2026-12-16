"use client";

import { ArrowRight, ExternalLink } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { authLinkClass } from "@/components/shared/auth-link";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/client";

const RESEND_COOLDOWN = 30;

const INBOXES = [
  { label: "Gmail", href: "https://mail.google.com" },
  { label: "Outlook", href: "https://outlook.live.com/mail" },
  { label: "Yahoo", href: "https://mail.yahoo.com" },
];

export function VerifyLinkForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams?.get("email")?.trim().toLowerCase() ?? "";
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function resendVerification() {
    if (!email) {
      toast.error("Please enter your email again.");
      router.push("/signup");
      return;
    }

    setIsResending(true);
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email,
      });
      if (error) throw error;
      setCooldown(RESEND_COOLDOWN);
      toast.success("Verification email sent. Check your inbox.");
    } catch (error) {
      toast.error(authErrorMessage(error, "We couldn't resend the verification email. Please try again."));
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="grid gap-4">
      {email && (
        <p className="rounded-lg border border-(--line) bg-(--surface) px-3.5 py-3 text-sm wrap-anywhere text-(--text-muted)">
          Sent to <strong className="font-semibold text-(--text)">{email}</strong>
        </p>
      )}

      <div>
        <p className="mb-2 text-sm font-semibold">Open your inbox</p>
        <div className="grid grid-cols-3 gap-2">
          {INBOXES.map(({ label, href }) => (
            <Button asChild key={label} variant="outline">
              <a href={href} rel="noreferrer" target="_blank">
                {label}
                <ExternalLink className="size-3.5 text-(--text-subtle)" />
              </a>
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-2.5">
        <Button className="h-11" onClick={() => router.push("/login")}>
          I&apos;ve verified my email <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-0.5" />
        </Button>

        <Button
          className="h-11"
          disabled={isResending || cooldown > 0}
          onClick={() => void resendVerification()}
          type="button"
          variant="outline"
        >
          {isResending && <Spinner />}
          {isResending
            ? "Sending..."
            : cooldown > 0
              ? `Resend available in ${cooldown}s`
              : "Resend verification email"}
        </Button>
      </div>

      <p className="text-center text-sm text-(--text-muted)">
        Wrong email?{" "}
        <button className={authLinkClass} onClick={() => router.push("/signup")} type="button">
          Change it
        </button>
      </p>
    </div>
  );
}

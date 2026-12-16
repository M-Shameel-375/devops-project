"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";

import { AuthAlert, type AuthAlertProps } from "@/components/shared/auth-alert";
import { AuthButton } from "@/components/shared/auth-button";
import { authLinkClass } from "@/components/shared/auth-link";
import { Divider } from "@/components/shared/divider";
import { FormInput, FormPassword } from "@/components/shared";
import { GoogleIcon } from "@/components/shared/google-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage, LOGIN_NOTICES } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/hard-navigate";
import { safeNextPath } from "@/shared/auth/safe-next-path";
import { LoginInput, loginSchema } from "@/shared/auth/schemas";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isGooglePending, setIsGooglePending] = useState(false);
  const [remember, setRemember] = useState(false);
  // Stays on after a successful sign-in, so the button keeps showing progress while the dashboard opens.
  const [redirecting, setRedirecting] = useState(false);
  const [alert, setAlert] = useState<AuthAlertProps | null>(() => {
    const notice = LOGIN_NOTICES[searchParams?.get("error") ?? searchParams?.get("notice") ?? ""];
    return notice ?? null;
  });

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isEmailPending },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(data: LoginInput) {
    const email = data.email.trim().toLowerCase();
    setAlert(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: data.password, remember }),
      });
      const result = (await response.json()) as {
        code?: string;
        message?: string;
        profileComplete?: boolean;
      };

      if (!response.ok) {
        if (result.code === "email_not_confirmed") {
          router.replace(`/signup-success?email=${encodeURIComponent(email)}`);
          return;
        }

        setAlert({
          tone: result.code === "no_account" || result.code === "account_locked" ? "warning" : "error",
          message: result.message ?? "We couldn't sign you in. Please try again.",
          action:
            result.code === "no_account"
              ? { href: "/signup", label: "Create an account" }
              : result.code === "account_locked"
                ? { href: "/forgot-password", label: "Reset password" }
                : undefined,
        });
        return;
      }

      const next = safeNextPath(searchParams?.get("next"), "/dashboard");

      setRedirecting(true);
      hardNavigate(next === "/" ? "/dashboard" : next);
    } catch (error) {
      setAlert({ tone: "error", message: authErrorMessage(error, "We couldn't sign you in. Please try again.") });
    }
  }

  async function handleWithGoogle() {
    setIsGooglePending(true);
    setAlert(null);

    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/callback?next=/dashboard`,
      },
    });

    if (error) {
      setIsGooglePending(false);
      setAlert({ tone: "error", message: authErrorMessage(error, "Google sign-in couldn't be started.") });
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
      {alert && <AuthAlert {...alert} />}

      <FieldGroup className="gap-4">
        <FormInput
          control={control}
          name="email"
          label="Email address"
          placeholder="name@example.com"
          type="email"
          leftIcon={<Mail />}
          autoComplete="email"
        />

        <FormPassword
          control={control}
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
        />
      </FieldGroup>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Checkbox id="remember" checked={remember} onCheckedChange={(value) => setRemember(value === true)} />
          <Label className="text-sm font-medium text-(--text-muted)" htmlFor="remember">Remember me for 30 days</Label>
        </div>

        <Link href="/forgot-password" className={`${authLinkClass} text-sm`}>
          Forgot password?
        </Link>
      </div>

      <Field className="gap-2">
        <Button className="h-11 w-full" type="submit" disabled={isEmailPending || isGooglePending || redirecting}>
          {redirecting ? (
            <>
              <Spinner /> Opening your dashboard...
            </>
          ) : isEmailPending ? (
            <>
              <Spinner /> Signing in...
            </>
          ) : (
            <>
              Sign in <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-0.5" />
            </>
          )}
        </Button>
      </Field>

      <Divider text="or" />

      <AuthButton
        onClick={handleWithGoogle}
        isPending={isGooglePending}
        disabled={isEmailPending}
        loadingText="Opening Google..."
      >
        <GoogleIcon />
        Continue with Google
      </AuthButton>

    </form>
  );
}

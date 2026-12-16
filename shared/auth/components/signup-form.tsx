"use client";

import { AuthAlert } from "@/components/shared/auth-alert";
import { AuthButton } from "@/components/shared/auth-button";
import { authLinkClass } from "@/components/shared/auth-link";
import { cn } from "@/lib/utils";
import { PasswordRules } from "@/components/shared/password-rules";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { SignUpInput, signUpSchema } from "@/shared/auth/schemas";
import { toast } from "sonner";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Divider } from "@/components/shared/divider";
import { GoogleIcon } from "@/components/shared/google-icon";
import { Button } from "@/components/ui/button";
import { FormInput, FormPassword } from "@/components/shared";
import { ArrowRight, CheckCircle2, CircleAlert, LoaderCircle, Mail, User } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function SignupForm() {
  const router = useRouter();
  const [emailCheck, setEmailCheck] = useState<{
    status: string;
    message: string;
  } | null>(null);
  const [checkedEmail, setCheckedEmail] = useState("");
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [formError, setFormError] = useState("");
  const [isGooglePending, setIsGooglePending] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    },
  });

  const password = useWatch({
    control,
    name: "password",
  });
  const email = useWatch({
    control,
    name: "email",
  });

  useEffect(() => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsCheckingEmail(true);

      try {
        const response = await fetch(
          `/api/auth/account-check?email=${encodeURIComponent(normalizedEmail)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const result = (await response.json()) as {
          status: string;
          message: string;
        };

        // The field's own validation already explains a badly formatted email.
        if (result.status === "invalid") {
          setCheckedEmail("");
          setEmailCheck(null);
          return;
        }

        setCheckedEmail(normalizedEmail);
        setEmailCheck(result);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setEmailCheck({
            status: "unavailable",
            message: "We could not check this email. Please try again.",
          });
        }
      } finally {
        setIsCheckingEmail(false);
      }
    }, 500);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [email]);

  const currentEmailCheck =
    checkedEmail === email.trim().toLowerCase() ? emailCheck : null;

  async function onSubmit(data: SignUpInput) {
    setFormError("");

    if (currentEmailCheck?.status !== "available") {
      setFormError(currentEmailCheck?.message ?? "Please wait while we check your email address.");
      return;
    }

    const normalizedEmail = data.email.trim().toLowerCase();

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => null) as { error?: string; email?: string; hasSession?: boolean } | null;
      if (!response.ok) {
        if (response.status === 409) {
          setEmailCheck({ status: "email_exists", message: result?.error ?? "An account with this email already exists." });
          setCheckedEmail(normalizedEmail);
          setFormError("An account with this email already exists. Please sign in instead.");
          return;
        }
        throw new Error(result?.error ?? "Your account couldn't be created. Please try again.");
      }

      const hasSession = result?.hasSession === true;
      toast.success(
        hasSession
          ? "Account created. Welcome to Skill-Verse."
          : "Account created. Check your inbox to verify your email.",
      );
      router.push(
        hasSession
          ? "/dashboard"
          : `/signup-success?email=${encodeURIComponent(result?.email ?? normalizedEmail)}`,
      );
    } catch (error) {
      setFormError(authErrorMessage(error, "Your account couldn't be created. Please try again."));
    }
  }

  async function handleWithGoogle() {
    const supabase = createClient();
    setIsGooglePending(true);
    setFormError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/callback?next=/dashboard`,
      },
    });

    if (error) {
      setIsGooglePending(false);
      setFormError(authErrorMessage(error, "Google sign-in couldn't be started."));
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
      {formError && <AuthAlert tone="error" message={formError} />}
      <FieldGroup className="gap-4">
        <div className="grid gap-3 min-[420px]:grid-cols-2">
          <FormInput
            control={control}
            name="firstName"
            label="First name"
            placeholder="First name"
            type="text"
            leftIcon={<User />}
            autoComplete="given-name"
          />
          <FormInput
            control={control}
            name="lastName"
            label="Last name"
            placeholder="Last name"
            type="text"
            leftIcon={<User />}
            autoComplete="family-name"
          />
        </div>
        <FormInput
          control={control}
          name="email"
          label="Email address"
          placeholder="name@example.com"
          type="email"
          leftIcon={<Mail />}
          rightIcon={
            isCheckingEmail ? (
              <LoaderCircle className="animate-spin" />
            ) : currentEmailCheck?.status === "available" ? (
              <CheckCircle2 className="text-(--success)" />
            ) : currentEmailCheck && currentEmailCheck.status !== "available" ? (
              <CircleAlert className="text-(--danger)" />
            ) : undefined
          }
          autoComplete="email"
        />
        {currentEmailCheck && (
          <p
            className={cn(
              "-mt-2.5 animate-in text-[13px] duration-200 fade-in slide-in-from-top-1",
              currentEmailCheck.status === "available" ? "text-(--success)" : "text-(--danger)",
            )}
            role={currentEmailCheck.status === "available" ? undefined : "alert"}
          >
            {currentEmailCheck.message}{" "}
            {currentEmailCheck.status !== "available" && (
              <Link
                className="font-semibold underline underline-offset-2"
                href={
                  currentEmailCheck.status === "unverified_exists"
                    ? `/signup-success?email=${encodeURIComponent(email.trim().toLowerCase())}`
                    : "/login"
                }
              >
                {currentEmailCheck.status === "unverified_exists"
                  ? "Verify email"
                  : "Sign in"}
              </Link>
            )}
          </p>
        )}
        <FormPassword
          control={control}
          name="password"
          label="Password"
          placeholder="Create a strong password"
          autoComplete="new-password"
        />

        <PasswordRules password={password} />
      </FieldGroup>

      <Field>
        <div className="flex items-start gap-2.5">
          <Checkbox id="accept-terms" required />
          <Label className="block text-sm leading-snug font-medium text-(--text-muted)" htmlFor="accept-terms">
            <span>
            I agree to the{" "}
            <Link
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className={authLinkClass}
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className={authLinkClass}
            >
              Privacy Policy.
            </Link>
            </span>
          </Label>
        </div>
      </Field>

      <Field>
        <Button
          className="h-11 w-full"
          type="submit"
          disabled={isPending || isCheckingEmail || currentEmailCheck?.status !== "available"}
        >
          {isPending ? (
            <>
              <Spinner /> Creating...
            </>
          ) : (
            <>
              Create account <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-0.5" />
            </>
          )}
        </Button>
      </Field>

      <Divider text="or" />

      <AuthButton
        onClick={handleWithGoogle}
        isPending={isGooglePending}
        disabled={isPending}
        loadingText="Opening Google..."
      >
        <GoogleIcon />
        Continue with Google
      </AuthButton>
    </form>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";

import { AuthAlert, type AuthAlertProps } from "@/components/shared/auth-alert";
import { BackButton } from "@/components/shared/back-button";
import { FormInput } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/client";
import { ForgotPasswordInput, forgotPasswordSchema } from "@/shared/auth/schemas";
import { useAuthFlow } from "./auth-flow-context";

const RESEND_COOLDOWN = 60;

export function ForgotForm() {
  const router = useRouter();
  const [alert, setAlert] = useState<AuthAlertProps | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const { setResetEmail } = useAuthFlow();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function onSubmit(data: ForgotPasswordInput) {
    const email = data.email.trim().toLowerCase();
    setAlert(null);

    try {
      const checkResponse = await fetch(
        `/api/auth/account-check?purpose=password-reset&email=${encodeURIComponent(email)}`,
        { cache: "no-store" },
      );
      const check = (await checkResponse.json()) as {
        status?: string;
        canReset?: boolean;
        message?: string;
      };

      if (!checkResponse.ok || !check.canReset) {
        const action =
          check.status === "available"
            ? { href: "/signup", label: "Create an account" }
            : check.status === "unverified_exists"
              ? { href: `/signup-success?email=${encodeURIComponent(email)}`, label: "Verify email" }
              : check.status === "google_exists"
                ? { href: "/login", label: "Go to sign in" }
                : undefined;

        setAlert({
          tone: check.status === "available" ? "warning" : "error",
          message: check.message ?? "This account can't use password reset.",
          action,
        });
        return;
      }

      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;

      setCooldown(RESEND_COOLDOWN);
      setResetEmail(email);
      setAlert({ tone: "success", message: `Reset link sent to ${email}. Check your inbox and spam folder.` });
    } catch (error) {
      setAlert({ tone: "error", message: authErrorMessage(error, "We couldn't send the reset link. Please try again.") });
    }
  }

  return (
    <>
      <BackButton onClick={() => router.push("/login")} />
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
        </FieldGroup>
        <Field>
          <Button className="h-11 w-full" type="submit" disabled={isPending || cooldown > 0}>
            {isPending ? (
              <>
                <Spinner /> Sending...
              </>
            ) : cooldown > 0 ? (
              `Send again in ${cooldown}s`
            ) : (
              "Send reset link"
            )}
          </Button>
        </Field>
        <p className="flex items-center gap-2.5 text-[13px] text-(--text-muted)">
          <LockKeyhole className="shrink-0" size={15} />
          For your security, the reset link expires automatically.
        </p>
      </form>
    </>
  );
}

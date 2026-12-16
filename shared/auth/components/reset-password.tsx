"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import { AuthAlert } from "@/components/shared/auth-alert";
import { BackButton } from "@/components/shared/back-button";
import { FormPassword } from "@/components/shared";
import { PasswordRules } from "@/components/shared/password-rules";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authErrorMessage } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/hard-navigate";
import { ResetPasswordInput, resetPasswordSchema } from "@/shared/auth/schemas";
import { useAuthFlow } from "./auth-flow-context";

const RECOVERY_FLAG = "sv-password-recovery";

type LinkState = "checking" | "ready" | "invalid";

function readLinkError() {
  const params = new URLSearchParams(`${window.location.search}&${window.location.hash.slice(1)}`);
  return params.get("error_code") ?? params.get("error");
}

function cameFromRecoveryLink() {
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));

  return search.has("code") || search.get("recovery") === "1" || hash.get("type") === "recovery";
}

export function ResetForm() {
  const router = useRouter();
  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [formError, setFormError] = useState("");
  const { setPassword } = useAuthFlow();

  const {
    control,
    handleSubmit,
    formState: { isSubmitting: isPending },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onChange",
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const password = useWatch({
    control,
    name: "password",
  });

  useEffect(() => {
    setPassword(password);
  }, [password, setPassword]);

  useEffect(() => {
    let active = true;

    async function checkLink() {
      const linkError = readLinkError();
      const fromLink = cameFromRecoveryLink();

      if (linkError) {
        if (active) setLinkState("invalid");
        return;
      }

      if (fromLink) window.sessionStorage.setItem(RECOVERY_FLAG, "1");

      // Waits for the Supabase client to finish exchanging the code in the link.
      const { data } = await createClient().auth.getSession();
      const recovering = window.sessionStorage.getItem(RECOVERY_FLAG) === "1";

      if (active) setLinkState(data.session && recovering ? "ready" : "invalid");
    }

    void checkLink();

    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(data: ResetPasswordInput) {
    const supabase = createClient();
    setFormError("");

    const { error } = await supabase.auth.updateUser({ password: data.password });

    if (error) {
      setFormError(authErrorMessage(error, "Your password couldn't be changed. Please try again."));
      return;
    }

    await fetch("/api/auth/clear-lockout", { method: "POST" }).catch(() => undefined);

    // Ends this session and any other session, including one an attacker may hold.
    await supabase.auth.signOut({ scope: "global" });
    window.sessionStorage.removeItem(RECOVERY_FLAG);
    hardNavigate("/login?notice=password_reset");
  }

  if (linkState === "checking") {
    return (
      <div aria-label="Checking your reset link" className="grid animate-pulse gap-3.5" role="status">
        <span className="h-11 rounded-lg bg-(--surface-3)" />
        <span className="h-11 rounded-lg bg-(--surface-3)" />
      </div>
    );
  }

  if (linkState === "invalid") {
    return (
      <div className="grid gap-2.5">
        <AuthAlert
          tone="error"
          message="This reset link is invalid or has expired. Links must be opened in the browser you requested them from."
        />
        <Button className="h-11" onClick={() => router.push("/forgot-password")}>Request a new link</Button>
        <BackButton onClick={() => router.push("/login")} />
      </div>
    );
  }

  return (
    <>
      <BackButton onClick={() => router.push("/login")} />
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        {formError && <AuthAlert tone="error" message={formError} />}
        <FieldGroup className="gap-4">
          <FormPassword
            control={control}
            name="password"
            label="New password"
            placeholder="Enter your new password"
            autoComplete="new-password"
          />

          <FormPassword
            control={control}
            name="confirmPassword"
            label="Confirm new password"
            placeholder="Re-enter your new password"
            autoComplete="new-password"
          />

          <PasswordRules password={password} />
        </FieldGroup>

        <Field>
          <Button className="h-11 w-full" type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Spinner /> Changing password...
              </>
            ) : (
              <>
                Change password <ArrowRight />
              </>
            )}
          </Button>
        </Field>
      </form>
    </>
  );
}

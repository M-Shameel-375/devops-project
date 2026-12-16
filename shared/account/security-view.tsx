"use client";

import { KeyRound, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { PasswordChangeForm } from "@/components/app-ui/password-change-form";
import { Badge } from "@/components/app-ui/primitives";
import { appFetch } from "@/lib/app-api";
import { useAppUser } from "@/shared/auth/app-user-context";
import { Card, PageHeader } from "@/shared/ui/page-parts";
import { OptionRow } from "./account-fields";
import { DevicesCard } from "./devices-card";
import { BlockedPeople, SafetyTips, SecurityCheckup, SignInMethods } from "./security-cards";

export function SecurityView() {
  const user = useAppUser();
  const [passwordOpen, setPasswordOpen] = useState(false);

  return (
    <>
      <PageHeader description="How you sign in, and how your account stays safe." title="Sign-in and security" />

      <div className="grid max-w-3xl gap-4">
        <SecurityCheckup />

        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
              <Mail size={17} />
            </span>
            <span className="grid min-w-0">
              <strong className="text-sm font-semibold wrap-anywhere">{user.email}</strong>
              <small className="text-[13px] text-(--text-muted)">Your sign-in email</small>
            </span>
          </div>
          <Badge tone={user.emailVerified ? "success" : "warning"}>{user.emailVerified ? "Verified" : "Not verified"}</Badge>
        </Card>

        <Card>
          <ul className="divide-y divide-(--line)">
            <OptionRow
              disabled={!user.hasPassword}
              icon={KeyRound}
              onClick={() => setPasswordOpen(true)}
              text={user.hasPassword ? "Update the password you sign in with" : "You sign in with Google, so there's no password here"}
              title="Change password"
            />
          </ul>
        </Card>

        <SignInMethods />
        <DevicesCard />
        <BlockedPeople />
        <SafetyTips />
      </div>

      <Modal description="You'll need your current password." onClose={() => setPasswordOpen(false)} open={passwordOpen} title="Change password">
        <PasswordChangeForm
          onCancel={() => setPasswordOpen(false)}
          onSave={async (body) => {
            await appFetch("/api/me/password", { method: "POST", body });
            setPasswordOpen(false);
            toast.success("Your password was changed.");
          }}
        />
      </Modal>
    </>
  );
}

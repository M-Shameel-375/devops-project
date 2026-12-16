"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthAlert } from "@/components/shared/auth-alert";
import { getPasswordRules, PasswordRules } from "@/components/shared/password-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

interface PasswordChangeFormProps {
  /** Sends the change. Throw to show an error. */
  onSave: (body: { currentPassword: string; newPassword: string }) => Promise<void>;
  onCancel: () => void;
}

export function PasswordChangeForm({ onSave, onCancel }: PasswordChangeFormProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const strong = getPasswordRules(next).every((rule) => rule.valid);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!strong) return;

    setSaving(true);
    setError("");

    try {
      await onSave({ currentPassword: current, newPassword: next });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your password couldn't be changed. Please try again.");
      setSaving(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      {error && <AuthAlert message={error} tone="error" />}

      <div className="grid gap-1.5">
        <Label className="text-sm font-semibold" htmlFor="password-current">Current password</Label>
        <Input autoComplete="current-password" autoFocus id="password-current" onChange={(event) => setCurrent(event.target.value)} required type={show ? "text" : "password"} value={current} />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-sm font-semibold" htmlFor="password-new">New password</Label>
        <div className="relative">
          <Input autoComplete="new-password" className="pr-11" id="password-new" onChange={(event) => setNext(event.target.value)} required type={show ? "text" : "password"} value={next} />
          <Button aria-label={show ? "Hide passwords" : "Show passwords"} className="absolute top-1.5 right-1.5" onClick={() => setShow((value) => !value)} size="icon-sm" type="button" variant="ghost">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        </div>
      </div>

      {next && <PasswordRules password={next} />}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving || !strong || !current} type="submit">
          {saving && <Spinner />}
          Change password
        </Button>
      </div>
    </form>
  );
}

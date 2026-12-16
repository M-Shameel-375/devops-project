"use client";

import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { PhotoPicker } from "@/shared/uploads/photo-picker";
import { Avatar, ErrorNote } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { useAppUser } from "@/shared/auth/app-user-context";
import { profileCompleteness } from "@/shared/account/completeness";
import { nextUsernameChange, normalizeUsername, USERNAME_CHANGE_DAYS } from "@/shared/account/username";
import { Card, CardHeader, PageHeader } from "@/shared/ui/page-parts";
import { Field, errorText } from "./account-fields";

export function ProfileView() {
  const user = useAppUser();
  const router = useRouter();
  const [values, setValues] = useState({ name: user.name, username: user.username, headline: user.headline, location: user.location, bio: user.bio });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photoOpen, setPhotoOpen] = useState(false);
  const nextChange = nextUsernameChange(user.usernameChangedAt);
  const completeness = profileCompleteness({ ...values, avatarUrl: user.avatarUrl });

  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await appFetch("/api/me/profile", { method: "PATCH", body: values });
      toast.success("Your profile was saved.");
      router.refresh();
    } catch (saveError) {
      setError(errorText(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader description="This is how other people see you on Skill-Verse." title="Profile" />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <Card className="overflow-hidden">
          <div className="bg-linear-to-b from-(--primary-soft) to-transparent p-5 dark:bg-none">
            <div className="relative w-fit">
              <Avatar initials={user.initials} size="lg" url={user.avatarUrl} />
              <button
                aria-label="Change profile picture"
                className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-lg border border-(--line) bg-(--surface) text-(--text-muted) shadow-(--shadow-sm) transition-colors duration-150 hover:text-(--text)"
                onClick={() => setPhotoOpen(true)}
                type="button"
              >
                <Camera size={14} />
              </button>
            </div>
            <h2 className="mt-4 font-heading text-lg font-semibold wrap-anywhere">{values.name || "Your name"}</h2>
            {values.headline && <p className="mt-0.5 text-sm wrap-anywhere text-(--text-muted)">{values.headline}</p>}
            {values.username && <p className="mt-0.5 text-[13px] wrap-anywhere text-(--text-subtle)">@{values.username}</p>}
            {values.location && <p className="mt-0.5 text-[13px] wrap-anywhere text-(--text-subtle)">{values.location}</p>}
          </div>
          {values.bio && <p className="border-t border-(--line) p-5 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{values.bio}</p>}
          <div className="border-t border-(--line) p-5">
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <span className="font-semibold">Profile strength</span>
              <span className="font-semibold tabular-nums">{completeness.percent}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-(--surface-3)">
              <span className={cn("block h-full rounded-full transition-[width] duration-500", completeness.low ? "bg-(--warning)" : "bg-(--primary-solid)")} style={{ width: `${completeness.percent}%` }} />
            </div>
            {completeness.missing.length > 0 && <p className="mt-2 text-[13px] text-(--text-muted)">Still missing: {completeness.missing.map((item) => item.label.toLowerCase()).join(", ")}.</p>}
          </div>
        </Card>

        <Card>
          <CardHeader title="Your details" />
          <form className="grid gap-4 p-5" onSubmit={handleSubmit}>
            {error && <ErrorNote message={error} />}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="profile-name" label="Display name">
                <Input id="profile-name" maxLength={60} minLength={2} onChange={set("name")} required value={values.name} />
              </Field>
              <Field
                hint={nextChange ? `You can change it again on ${nextChange.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.` : `Lowercase letters, numbers and _. Once every ${USERNAME_CHANGE_DAYS} days.`}
                id="profile-username"
                label="Username"
              >
                <Input
                  disabled={Boolean(nextChange)}
                  id="profile-username"
                  maxLength={30}
                  minLength={3}
                  onChange={(event) => setValues((current) => ({ ...current, username: normalizeUsername(event.target.value).replace(/[^a-z0-9_]/g, "") }))}
                  pattern="[a-z0-9_]+"
                  required
                  value={values.username}
                />
              </Field>
              <Field id="profile-headline" label="Headline">
                <Input id="profile-headline" maxLength={100} onChange={set("headline")} placeholder="For example: CS graduate learning backend" value={values.headline} />
              </Field>
              <Field id="profile-location" label="Location">
                <Input id="profile-location" maxLength={80} onChange={set("location")} placeholder="City, country" value={values.location} />
              </Field>
            </div>

            <Field hint={`${values.bio.length}/500`} id="profile-bio" label="Bio">
              <textarea
                className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
                id="profile-bio"
                maxLength={500}
                onChange={set("bio")}
                placeholder="What are you working towards?"
                rows={4}
                value={values.bio}
              />
            </Field>

            <div>
              <Button disabled={saving} type="submit">
                {saving && <Spinner />}
                Save profile
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Modal description="Shown beside your name across Skill-Verse." onClose={() => setPhotoOpen(false)} open={photoOpen} title="Change profile picture">
        <PhotoPicker
          avatarUrl={user.avatarUrl}
          initials={user.initials}
          onCancel={() => setPhotoOpen(false)}
          onSave={async (avatarUrl) => {
            await appFetch("/api/me/profile", { method: "PUT", body: { avatarUrl } });
            setPhotoOpen(false);
            toast.success(avatarUrl ? "Your profile picture was changed." : "Your profile picture was removed.");
            router.refresh();
          }}
        />
      </Modal>
    </>
  );
}

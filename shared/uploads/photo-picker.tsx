"use client";

import { generateReactHelpers } from "@uploadthing/react";
import { Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { OurFileRouter } from "@/shared/uploads/uploadthing";
import { Avatar } from "@/components/app-ui/primitives";

const { useUploadThing } = generateReactHelpers<OurFileRouter>();

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

interface PhotoPickerProps {
  avatarUrl: string | null;
  initials: string;
  /** Saves the uploaded photo, or removes it with null. Throw to show an error. */
  onSave: (avatarUrl: string | null) => Promise<void>;
  onCancel: () => void;
}

export function PhotoPicker({ avatarUrl, initials, onSave, onCancel }: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(url: string | null) {
    setSaving(true);
    setError("");

    try {
      await onSave(url);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your photo couldn't be saved. Please try again.");
      setSaving(false);
    }
  }

  const { startUpload, isUploading } = useUploadThing("profileAvatar", {
    onUploadError: (uploadError) => setError(uploadError.message || "The upload failed. Please try again."),
    onClientUploadComplete: (files) => {
      const url = files?.[0]?.ufsUrl;

      if (url) void save(url);
      else setError("The upload finished, but no image came back. Please try again.");
    },
  });

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Choose a PNG or JPG image.");
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setError("Choose an image smaller than 4 MB.");
      return;
    }

    setError("");
    void startUpload([file]);
  }

  const busy = saving || isUploading;

  return (
    <div className="grid gap-4">
      {error && <AuthAlert message={error} tone="error" />}

      <div className="flex items-center gap-4">
        <Avatar initials={initials} size="lg" url={avatarUrl} />
        <p className="text-sm text-(--text-muted)">PNG or JPG, up to 4 MB.</p>
      </div>

      <input accept="image/png,image/jpeg" className="sr-only" onChange={handleFile} ref={inputRef} tabIndex={-1} type="file" />

      <div className="flex flex-wrap justify-end gap-2">
        {avatarUrl && (
          <Button className="mr-auto" disabled={busy} onClick={() => void save(null)} type="button" variant="ghost">
            <Trash2 size={16} /> Remove
          </Button>
        )}
        <Button onClick={onCancel} type="button" variant="outline">Cancel</Button>
        <Button disabled={busy} onClick={() => inputRef.current?.click()} type="button">
          {busy ? <Spinner /> : <UploadCloud size={16} />}
          {busy ? "Uploading..." : "Choose a photo"}
        </Button>
      </div>
    </div>
  );
}

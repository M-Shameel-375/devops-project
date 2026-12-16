
"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type AuthButtonProps = {
  onClick: () => void;
  isPending?: boolean;
  children?: ReactNode;
  loadingText?: string;
  type?: "button" | "submit";
  disabled?: boolean;
};

export function AuthButton({
  onClick,
  isPending = false,
  children = "Continue with Google",
  loadingText = "Redirecting...",
  type = "button",
  disabled = false,
}: AuthButtonProps) {
  return (
    <Button
      type={type}
      variant="outline"
      onClick={onClick}
      disabled={disabled || isPending}
      className="h-11 w-full"
    >
      {isPending ? (
        <>
          <Spinner />
          {loadingText}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

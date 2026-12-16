
"use client";

import { useState } from "react";
import {
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Eye, EyeOff, Lock } from "lucide-react";

import { FormInput } from "@/components/shared/form-input";
import { Button } from "@/components/ui/button";

type FormPasswordProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
};

export function FormPassword<T extends FieldValues>({
  control,
  name,
  label = "Password",
  placeholder = "Enter your password",
  autoComplete = "current-password",
  disabled = false,
}: FormPasswordProps<T>) {
  const [visible, setVisible] = useState(false);

  return (
    <FormInput
      control={control}
      name={name}
      label={label}
      placeholder={placeholder}
      type={visible ? "text" : "password"}
      leftIcon={<Lock />}
      disabled={disabled}
      autoComplete={autoComplete}
      rightIcon={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </Button>
      }
    />
  );
}

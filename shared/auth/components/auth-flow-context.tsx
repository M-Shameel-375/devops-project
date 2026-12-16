"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface AuthFlowValue {
  /** The password being typed on the reset page, so the side panel can respond to it. */
  password: string;
  setPassword: (value: string) => void;
  /** The address a reset link was sent to, once it has been sent. */
  resetEmail: string | null;
  setResetEmail: (value: string | null) => void;
}

const AuthFlowContext = createContext<AuthFlowValue | null>(null);

export function useAuthFlow() {
  const value = useContext(AuthFlowContext);
  if (!value) throw new Error("useAuthFlow must be used inside AuthFlowProvider");
  return value;
}

export function AuthFlowProvider({ children }: { children: ReactNode }) {
  const [password, setPassword] = useState("");
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const value = useMemo(() => ({ password, setPassword, resetEmail, setResetEmail }), [password, resetEmail]);

  return <AuthFlowContext.Provider value={value}>{children}</AuthFlowContext.Provider>;
}

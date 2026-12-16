"use client";

import { createContext, useContext, useEffect } from "react";

/**
 * Lets a page ask the app shell to step aside on phones, so it can use the whole screen.
 * An open chat does this, the way messaging apps hide their tabs inside a conversation.
 */
export const ShellChromeContext = createContext<(immersive: boolean) => void>(() => {});

export function useImmersiveOnPhones(immersive: boolean) {
  const setImmersive = useContext(ShellChromeContext);
  useEffect(() => {
    setImmersive(immersive);
    return () => setImmersive(false);
  }, [immersive, setImmersive]);
}

/** The title the app's top bar shows, so a page can skip repeating it on phones. */
export const ShellTitleContext = createContext("");

export function useShellTitle() {
  return useContext(ShellTitleContext);
}

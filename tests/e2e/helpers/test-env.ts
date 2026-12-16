import fs from "node:fs";
import path from "node:path";

/**
 * Reads .env.local (the app's settings) and .env.test.local (the test accounts)
 * into process.env, without overwriting values already set.
 */
export function loadTestEnv() {
  for (const file of [".env.local", ".env.test.local"]) {
    const full = path.join(process.cwd(), file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
      // Accepts KEY=value and KEY = value, with or without quotes.
      const match = /^([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line.trim());
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

export type Role = "member" | "partner" | "admin";

/** The sign-in details for a test account, or null when it isn't set up. */
export function account(role: Role) {
  const prefix = { member: "E2E_MEMBER", partner: "E2E_PARTNER", admin: "E2E_ADMIN" }[role];
  const email = process.env[`${prefix}_EMAIL`];
  const password = process.env[`${prefix}_PASSWORD`];
  return email && password ? { email, password, username: process.env[`${prefix}_USERNAME`] ?? "" } : null;
}

/** Where a signed-in session is saved, so each test doesn't have to sign in again. */
export const sessionFile = (role: Role) => path.join(process.cwd(), "tests", "e2e", ".auth", `${role}.json`);

import * as z from "zod";

import { normalizeUsername, usernameProblem } from "@/shared/account/username";

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60),
  username: z
    .string()
    .transform(normalizeUsername)
    .superRefine((value, context) => {
      const problem = usernameProblem(value);
      if (problem) context.addIssue({ code: "custom", message: problem });
    }),
  headline: z.string().trim().max(100),
  location: z.string().trim().max(80),
  bio: z.string().trim().max(500),
});

export const preferencesSchema = z.object({
  profileVisibility: z.enum(["public", "private"]),
  showOnlineStatus: z.boolean(),
  emailNotifications: z.boolean(),
  inappNotifications: z.boolean(),
  timezone: z.string().trim().max(60).refine((zone) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, "Choose a valid time zone."),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;

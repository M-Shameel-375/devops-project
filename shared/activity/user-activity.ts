import { createAdminClient } from "@/lib/supabase/admin";

export type ActivityCategory = "Account" | "Skills" | "Swaps" | "Security";

export async function recordActivity(
  userId: string,
  category: ActivityCategory,
  event: string,
  detail: string,
): Promise<void> {
  try {
    const { error } = await createAdminClient().from("user_activity_logs").insert({
      user_id: userId,
      action: event,
      entity_type: category,
      metadata: { detail },
    });

    if (error) {
      console.error("Failed to record user activity log:", error.message);
    }
  } catch (error) {
    console.error("Error recording user activity:", error);
  }
}

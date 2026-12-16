import type { PersonRef } from "@/modules/admin/lib/moderation";
import { createAdminClient } from "@/lib/supabase/admin";

type Service = ReturnType<typeof createAdminClient>;

/** Names for a set of member ids. Missing accounts read as "Removed account". */
export async function personRefs(service: Service, ids: (string | null)[]) {
  const unique = [...new Set(ids.filter(Boolean) as string[])];
  const map = new Map<string, PersonRef>();
  if (unique.length === 0) return map;

  const { data } = await service.from("profiles").select("id, display_name, full_name, username").in("id", unique);
  (data ?? []).forEach((row) => map.set(row.id, { id: row.id, name: row.display_name || row.full_name || "Member", username: row.username ?? "" }));
  return map;
}

export const personOrRemoved = (map: Map<string, PersonRef>, id: string | null): PersonRef => (id && map.get(id)) || { id: id ?? "", name: "Removed account", username: "" };

/** Case-insensitive name check, so the catalog never holds "Python" and "python". */
export async function nameTaken(service: Service, table: "skills" | "skill_categories", name: string, exceptId?: string) {
  let query = service.from(table).select("id").ilike("name", name.replace(/[%_\\]/g, "\\$&"));
  if (exceptId) query = query.neq("id", exceptId);
  const { data } = await query.limit(1);
  return Boolean(data?.length);
}

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

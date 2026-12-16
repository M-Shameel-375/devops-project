import { NextResponse } from "next/server";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { getAuditRows } from "@/modules/admin/server/admin-log";

export async function GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  try {
    return NextResponse.json(await getAuditRows(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load audit log.", error);
    return NextResponse.json({ error: "Unable to load the audit log." }, { status: 500 });
  }
}

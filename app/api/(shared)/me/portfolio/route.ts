import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { portfolioSchema, readLinks, readPortfolio, type PortfolioData } from "@/shared/account/portfolio";
import { recordActivity } from "@/shared/activity/user-activity";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { data, error } = await createAdminClient().from("profiles").select("username, banner_url, links, portfolio, portfolio_public").eq("id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load your portfolio." }, { status: 500 });

  const body: PortfolioData = {
    username: data?.username ?? "",
    bannerUrl: data?.banner_url ?? null,
    links: readLinks(data?.links),
    portfolio: readPortfolio(data?.portfolio),
    portfolioPublic: Boolean(data?.portfolio_public),
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

/** Saves links, projects and whether the public page is on. */
async function __httpMetrics_PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = portfolioSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check your links and projects." }, { status: 400 });

  const { links, portfolio, portfolioPublic } = body.data;
  const { error } = await createAdminClient().from("profiles").update({ links, portfolio, portfolio_public: portfolioPublic }).eq("id", user.id);
  if (error) {
    console.error("Failed to save portfolio.", error.message);
    return NextResponse.json({ error: "Unable to save your portfolio." }, { status: 500 });
  }

  await recordActivity(user.id, "Account", "Updated portfolio", portfolioPublic ? "Updated the portfolio. The public page is on." : "Updated the portfolio.");
  return NextResponse.json({ success: true });
}

export const GET = withHttpMetrics("GET", "/api/me/portfolio", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/me/portfolio", __httpMetrics_PATCH);

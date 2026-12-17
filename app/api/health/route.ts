import { withHttpMetrics } from "@/lib/http-metrics";

export const dynamic = "force-dynamic";

async function __httpMetrics_GET() {
  return Response.json({
    status: "ok",
    version: process.env.NEXT_PUBLIC_APP_VERSION ?? "v1.0.0",
    time: new Date().toISOString(),
  });
}

export const GET = withHttpMetrics("GET", "/api/health", __httpMetrics_GET);

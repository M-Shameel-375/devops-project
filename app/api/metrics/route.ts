import { registry } from "@/lib/metrics";
import { withHttpMetrics } from "@/lib/http-metrics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function __httpMetrics_GET() {
  return new Response(await registry.metrics(), {
    headers: { "Content-Type": registry.contentType },
  });
}

export const GET = withHttpMetrics("GET", "/api/metrics", __httpMetrics_GET);

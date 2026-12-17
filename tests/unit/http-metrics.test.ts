import { beforeEach, describe, expect, it } from "vitest";

import { withHttpMetrics } from "@/lib/http-metrics";
import {
  httpRequestDurationSeconds,
  httpRequestsTotal,
  registry,
} from "@/lib/metrics";

describe("HTTP metrics", () => {
  beforeEach(() => {
    httpRequestsTotal.reset();
    httpRequestDurationSeconds.reset();
  });

  it("counts returned responses by method, route, and status", async () => {
    const handler = withHttpMetrics(
      "GET",
      "/api/example",
      async (request: Request) => {
        expect(request.url).toBe("http://localhost/api/example");
        return new Response("unavailable", { status: 503 });
      },
    );

    await handler(new Request("http://localhost/api/example"));

    const counter = await registry.getSingleMetricAsString(
      "http_requests_total",
    );
    const duration = await registry.getSingleMetricAsString(
      "http_request_duration_seconds",
    );

    expect(counter).toContain(
      'method="GET",route="/api/example",status_code="503"',
    );
    expect(duration).toContain(
      'http_request_duration_seconds_count{method="GET",route="/api/example"} 1',
    );
  });

  it("records thrown handlers as 500 errors and rethrows", async () => {
    const error = new Error("handler failed");
    const handler = withHttpMetrics("POST", "/api/example", async () => {
      throw error;
    });

    await expect(handler()).rejects.toBe(error);

    const counter = await registry.getSingleMetricAsString(
      "http_requests_total",
    );
    expect(counter).toContain(
      'method="POST",route="/api/example",status_code="500"',
    );
  });

  it("keeps Next.js redirect exceptions out of the 5xx count", async () => {
    const error = Object.assign(new Error("redirect"), {
      digest: "NEXT_REDIRECT;replace;/login;307;",
    });
    const handler = withHttpMetrics("GET", "/confirm", async () => {
      throw error;
    });

    await expect(handler()).rejects.toBe(error);

    const counter = await registry.getSingleMetricAsString(
      "http_requests_total",
    );
    expect(counter).toContain(
      'method="GET",route="/confirm",status_code="307"',
    );
  });
});

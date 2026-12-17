import client from "prom-client";

type HttpRequestLabels = "method" | "route" | "status_code";
type HttpDurationLabels = "method" | "route";

type MetricsState = {
  registry: client.Registry;
  httpRequestsTotal: client.Counter<HttpRequestLabels>;
  httpRequestDurationSeconds: client.Histogram<HttpDurationLabels>;
};

const g = globalThis as typeof globalThis & {
  __skillVerseMetrics?: MetricsState;
};

if (!g.__skillVerseMetrics) {
  const registry = new client.Registry();
  client.collectDefaultMetrics({ register: registry });

  const httpRequestsTotal = new client.Counter<HttpRequestLabels>({
    name: "http_requests_total",
    help: "Total number of HTTP API requests",
    labelNames: ["method", "route", "status_code"],
    registers: [registry],
  });

  const httpRequestDurationSeconds =
    new client.Histogram<HttpDurationLabels>({
      name: "http_request_duration_seconds",
      help: "HTTP API handler duration in seconds",
      labelNames: ["method", "route"],
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
      registers: [registry],
    });

  g.__skillVerseMetrics = {
    registry,
    httpRequestsTotal,
    httpRequestDurationSeconds,
  };
}

export const registry = g.__skillVerseMetrics.registry;
export const httpRequestsTotal = g.__skillVerseMetrics.httpRequestsTotal;
export const httpRequestDurationSeconds =
  g.__skillVerseMetrics.httpRequestDurationSeconds;

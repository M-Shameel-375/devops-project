import {
  httpRequestDurationSeconds,
  httpRequestsTotal,
} from "@/lib/metrics";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS" | "HEAD";
type HandlerResult = Response | void;

function statusCodeForThrownError(error: unknown): string {
  if (
    typeof error !== "object" ||
    error === null ||
    !("digest" in error) ||
    typeof error.digest !== "string"
  ) {
    return "500";
  }

  const parts = error.digest.split(";").filter(Boolean);
  if (
    parts[0] !== "NEXT_REDIRECT" ||
    (parts[1] !== "push" && parts[1] !== "replace")
  ) {
    return "500";
  }

  const statusCode = parts[parts.length - 1];
  return statusCode === "303" || statusCode === "307" || statusCode === "308"
    ? statusCode
    : "500";
}

export function withHttpMetrics<Arguments extends unknown[]>(
  method: HttpMethod,
  route: string,
  handler: (...args: Arguments) => HandlerResult | Promise<HandlerResult>,
): (...args: Arguments) => Promise<HandlerResult> {
  return async (...args) => {
    const startedAt = process.hrtime.bigint();
    let statusCode = "500";

    try {
      const response = await handler(...args);
      if (response instanceof Response) {
        statusCode = String(response.status);
      }
      return response;
    } catch (error) {
      statusCode = statusCodeForThrownError(error);
      throw error;
    } finally {
      if (route !== "/api/health" && route !== "/api/metrics") {
        httpRequestsTotal.inc({ method, route, status_code: statusCode });
        const durationSeconds =
          Number(process.hrtime.bigint() - startedAt) / 1_000_000_000;
        httpRequestDurationSeconds.observe(
          { method, route },
          durationSeconds,
        );
      }
    }
  };
}

import client from "prom-client";

const g = globalThis as unknown as { __registry?: client.Registry };

if (!g.__registry) {
  g.__registry = new client.Registry();
  client.collectDefaultMetrics({ register: g.__registry });
}

export const registry = g.__registry;

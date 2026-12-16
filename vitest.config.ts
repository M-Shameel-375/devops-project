import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/** Unit tests: fast checks of the app's rules, with no browser, server or database. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});

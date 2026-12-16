import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Keeps the layers apart: see "Folder structure" in README.md. */
const boundary = (message, group) => ({
  "no-restricted-imports": ["error", { patterns: [{ group, message }] }],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["lib/**", "components/**", "providers/**"],
    rules: boundary("lib and components are the foundation: they can't import shared code, modules or routes.", ["@/shared/*", "@/modules/*", "@/app/*"]),
  },
  {
    files: ["shared/**"],
    rules: boundary("Shared code is used by every module, so it can't import a module or a route.", ["@/modules/*", "@/app/*"]),
  },
  {
    files: ["modules/peer-to-peer/**"],
    rules: boundary("Modules don't import each other or routes. Move what both need into shared/.", ["@/modules/*", "!@/modules/peer-to-peer", "@/app/*"]),
  },
  {
    files: ["modules/mentoring/**"],
    rules: boundary("Modules don't import each other or routes. Move what both need into shared/.", ["@/modules/*", "!@/modules/mentoring", "@/app/*"]),
  },
  {
    files: ["modules/ai-tutor/**"],
    rules: boundary("Modules don't import each other or routes. Move what both need into shared/.", ["@/modules/*", "!@/modules/ai-tutor", "@/app/*"]),
  },
  {
    files: ["modules/admin/**"],
    rules: boundary("Admin code can use any module, but not routes.", ["@/app/*"]),
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

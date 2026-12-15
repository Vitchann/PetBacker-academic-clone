import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const restrict = (patterns, message) => ({ "no-restricted-imports": ["error", { patterns: [{ group: patterns, message }] }] });

const config = [
  ...next,
  ...ts,
  // Keeps the backend/frontend split honest. Type-only imports of DTOs are fine.
  {
    files: ["src/frontend/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns: [{ group: ["@/backend/*"], allowTypeImports: true, message: "The frontend talks to the backend through /api. Import types only." }] }],
      // Photos come from the database-backed /api/media route or small local files.
      "@next/next/no-img-element": "off",
    },
  },
  { files: ["src/app/**/*.tsx"], rules: { "@next/next/no-img-element": "off" } },
  { files: ["src/backend/**/*.ts"], rules: restrict(["@/frontend/*", "@/app/*"], "The backend must not depend on the user interface.") },
  { files: ["src/shared/**/*.ts"], rules: restrict(["@/backend/*", "@/frontend/*", "@/app/*"], "Shared rules must stay framework-free.") },
  // API responses are asserted field by field in the tests.
  { files: ["tests/**/*.ts"], rules: { "@typescript-eslint/no-explicit-any": "off" } },
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "playwright-report/**", "test-results/**"] },
];
export default config;

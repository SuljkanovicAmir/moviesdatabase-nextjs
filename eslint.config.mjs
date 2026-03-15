import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import unicorn from "eslint-plugin-unicorn";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,

  // Tier 1: TypeScript strict rules (beyond what next includes)
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/consistent-type-imports": [
        "warn",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // no-floating-promises requires typed linting — enable with parserOptions.project if needed
      // "@typescript-eslint/no-floating-promises": "error",
    },
  },

  // Tier 1: Unicorn — high-signal subset only
  {
    plugins: { unicorn },
    rules: {
      "unicorn/no-array-for-each": "warn",
      "unicorn/prefer-ternary": "warn",
      "unicorn/no-useless-undefined": "warn",
    },
  },

  // Tier 2: Import ordering and deduplication
  {
    plugins: { import: importPlugin },
    rules: {
      "import/no-duplicates": "error",
      "import/order": [
        "warn",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            ["parent", "sibling", "index"],
          ],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
    },
  },

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".claude/**",
    ".claude-flow/**",
  ]),
]);

export default eslintConfig;

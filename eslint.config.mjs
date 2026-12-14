import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // One tooltip (Rob, 2026-12-13: "lets unify the tooltips"): data-tip,
    // shown by TipLayer, never the browser's own title.
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXOpeningElement[name.name=/^[a-z]/]:not([name.name='iframe']):not([name.name='title']) > JSXAttribute[name.name='title']",
          message:
            "Use data-tip (the shared tooltip, components/myrtle/tip.tsx), not title.",
        },
      ],
    },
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

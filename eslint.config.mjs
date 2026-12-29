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
  {
    // Pictures read from the media host when one is set (media-to-r2):
    // MediaImage puts the host on, so nothing imports next/image directly.
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/components/myrtle/media-image.tsx",
      // its client half, which marks a picture that fails (media-fail-soft)
      "src/components/myrtle/fail-soft-image.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/image",
              message:
                "Import Image from @/components/myrtle/media-image, which serves art from the media host (media-to-r2).",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // the browser tests' reports, some with a viewer's code in them
    "playwright-report/**",
    "test-results/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

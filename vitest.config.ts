import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "scripts/**/*.test.ts"],
    environment: "node",
    // many tests read the whole content tree on first call: on a busy Mac
    // (load past 25 while builds and jobs run) the default 5 s refused pushes
    // that didn't touch them
    testTimeout: 30_000,
  },
});

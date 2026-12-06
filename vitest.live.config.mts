import { defineConfig } from "vitest/config";
import base from "./vitest.config.mts";

export default defineConfig({
  ...base,
  test: { ...base.test, include: ["tests/live/**/*.test.ts"], testTimeout: 60_000, fileParallelism: false },
});

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.spec.ts"],
    globals: false,
    coverage: {
      reporter: ["text", "html"],
      provider: "v8"
    }
  }
});

import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.js",
    coverage: {
      provider: "v8",
      include: ["src/api/**", "src/components/**", "src/hooks/**", "src/pages/**", "src/utils/**"],
      exclude: ["**/*.test.{js,jsx}", "**/*.css"],
      reporter: ["text", "html"],
      thresholds: { statements: 70, lines: 70 },
    },
  },
});
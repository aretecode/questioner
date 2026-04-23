import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environmentMatchGlobs: [["tests/widget.test.tsx", "happy-dom"]],
    setupFiles: ["tests/setup.ts"],
  },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { pagesBase } from "./scripts/pages-base.ts";

export default defineConfig({
  plugins: [react()],
  // Local, CI, and PR artifact builds stay relative.
  // Pages builds use PAGES_BASE, which defaults to /bell-and-whisker/.
  // A custom domain at the site root uses PAGES_BASE=/.
  base: pagesBase(),
  build: {
    target: "es2022",
    sourcemap: true,
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Project Pages live under /bell-and-whisker/. Local, CI, and PR artifact builds stay relative.
  base: process.env.GITHUB_PAGES === "true" ? "/bell-and-whisker/" : "./",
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

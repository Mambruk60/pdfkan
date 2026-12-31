import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative base: the same build is served at /app/ on GitHub Pages, at the
  // root inside the Android WebView, and from any subpath without rewriting.
  base: "./",
  plugins: [react()],
  build: { target: "es2022" },
  optimizeDeps: {
    // qpdf-wasm resolves its worker + wasm with new URL(..., import.meta.url);
    // pre-bundling would move the module away from those assets.
    exclude: ["@mssio/qpdf-wasm", "@jsquash/oxipng", "@jsquash/jpeg", "@jsquash/resize"],
  },
});

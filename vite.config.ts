import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { target: "es2022" },
  optimizeDeps: {
    // qpdf-wasm resolves its worker + wasm with new URL(..., import.meta.url);
    // pre-bundling would move the module away from those assets.
    exclude: ["@mssio/qpdf-wasm", "@jsquash/oxipng", "@jsquash/jpeg", "@jsquash/resize"],
  },
});

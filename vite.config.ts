import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// `vite build --mode preview` makes a self-contained preview build with
// relative paths (it can be opened from any folder or link).
export default defineConfig(({ mode }) => ({
  base: mode === "preview" ? "./" : "/",
  define: mode === "preview" ? { "import.meta.env.VITE_PREVIEW": JSON.stringify("1") } : {},
  plugins: [react(), tailwindcss()],
  build: {
    outDir: mode === "preview" ? "dist-preview" : "dist",
    // One bundle on purpose (about 170 KB gzipped): the offline demo file
    // inlines it, and the whole site loads in one request.
    chunkSizeWarningLimit: 700,
  },
}));

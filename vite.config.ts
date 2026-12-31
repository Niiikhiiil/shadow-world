import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: { input: { home: "index.html", guide: "guide/index.html" } },
  },
});

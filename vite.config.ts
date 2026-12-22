import { existsSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  define: {
    "import.meta.env.VITE_PORTRAIT_READY": JSON.stringify(
      [1, 2, 3, 4, 5].every(
        (id) =>
          existsSync("public/video/portrait/" + id + ".mp4") &&
          existsSync("public/video/portrait/" + id + ".png"),
      ),
    ),
  },
  plugins: [react(), tailwind()],
  server: {
    fs: {
      deny: ["**/.local/**", "**/.recordings/**", "**/.env*", "**/.git/**"],
    },
  },
});

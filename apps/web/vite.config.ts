import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const webRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: webRoot,
  server: { port: 5175, strictPort: true },
  preview: { port: 5175, strictPort: true },
  plugins: [react()],
});

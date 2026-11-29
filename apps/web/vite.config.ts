import { copyFileSync, createReadStream, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webRoot, "../..");
const costDoc = path.join(repoRoot, "docs/developer-cost-estimates.html");

function sendCostDoc(res: { setHeader: (k: string, v: string) => void }) {
  res.setHeader("content-type", "text/html; charset=utf-8");
  createReadStream(costDoc).pipe(res as NodeJS.WritableStream);
}

export default defineConfig({
  root: webRoot,
  server: { port: 5175, strictPort: true },
  preview: { port: 5175, strictPort: true },
  plugins: [
    react(),
    {
      name: "cost-doc",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split("?")[0] !== "/developer-cost-estimates.html") return next();
          if (!existsSync(costDoc)) return next();
          sendCostDoc(res);
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split("?")[0] !== "/developer-cost-estimates.html") return next();
          if (!existsSync(costDoc)) return next();
          sendCostDoc(res);
        });
      },
      closeBundle() {
        if (!existsSync(costDoc)) return;
        const dist = path.join(webRoot, "dist");
        mkdirSync(dist, { recursive: true });
        copyFileSync(costDoc, path.join(dist, "developer-cost-estimates.html"));
      },
    },
  ],
});

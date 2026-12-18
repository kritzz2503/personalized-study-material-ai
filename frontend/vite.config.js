import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stat } from "node:fs/promises";
import path from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));

// Dev only: runs files from /api the way Vercel does.
function localApi() {
  return {
    name: "local-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        if (!url.pathname.startsWith("/api/")) return next();

        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (data) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
        };

        const name = url.pathname.slice("/api/".length);
        if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
          return res.status(404).json({ error: "API route not found" });
        }
        const file = path.join(root, "api", `${name}.js`);

        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 50_000) return res.status(413).json({ error: "Request too large" });
        }
        try {
          req.body = raw ? JSON.parse(raw) : {};
        } catch {
          return res.status(400).json({ error: "Invalid JSON" });
        }

        let mod;
        try {
          const { mtimeMs } = await stat(file);
          mod = await import(/* @vite-ignore */ `${pathToFileURL(file).href}?v=${mtimeMs}`);
        } catch (err) {
          console.error(`[local-api] could not load ${file}:`, err.message);
          return res.status(404).json({ error: "API route not found" });
        }

        // Accept the handler even if the loader wrapped it one level deeper.
        const handler = [mod.default, mod.default?.default, mod.handler].find(
          (fn) => typeof fn === "function"
        );
        if (!handler) {
          console.error(
            `[local-api] no handler function found in api/${name}.js. Exports:`,
            Object.keys(mod),
            "typeof default:",
            typeof mod.default
          );
          return res.status(500).json({ error: "API handler not found" });
        }

        try {
          await handler(req, res);
        } catch (err) {
          console.error("[local-api] handler crashed:", err);
          if (!res.headersSent) res.status(500).json({ error: "Server error" });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Make non-VITE_ variables (Gemini key) available to the local API only.
  Object.assign(process.env, loadEnv(mode, root, ""));
  return { plugins: [react(), localApi()] };
});
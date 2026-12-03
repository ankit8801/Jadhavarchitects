import { brickClient } from "@brickkit/cli/vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // Loads server/app.ts in-process (virtual:brick-app) and keeps src/lib/contract.ts in sync.
    brickClient({ entry: "./server/app.ts", output: "src/lib/contract.ts", dashboard: false }),
    tailwindcss(),
    // MUST come before react()
    tanstackStart(),
    nitro({ preset: process.env.VERCEL === "1" ? "vercel" : "node-server" }),
    react(),
  ],
  resolve: {
    alias: { "@": new URL("./src", import.meta.url).pathname },
  },
  environments: {
    nitro: {
      build: {
        // @brickkit/effect loads its SQLite driver lazily; this app is Postgres-only, so leave it out of the bundle.
        rollupOptions: { external: [/^@effect\/sql-sqlite-bun/, /^drizzle-orm\/effect-sqlite-bun/] },
      },
    },
  },
  server: {
    watch: {
      usePolling: true,
      interval: 100,
    },
  },
});

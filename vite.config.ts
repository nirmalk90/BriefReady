import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { samples } from "./packages/shared/src/samples";
import { assemble } from "./apps/api/src/analysis";

const bakery = assemble(samples[0].text);
const preview = ["features", "timeline", "budget"].map((category) => {
  const r = bakery.requirements.find((item) => item.category === category)!;
  return {
    status: r.status,
    quote: r.evidence[0] ?? null,
    title: category === "timeline" ? "Launch deadline" : r.title,
  };
});

export default defineConfig({
  root: "apps/web",
  plugins: [react(), tailwindcss()],
  define: { __SAMPLE_REVIEW__: JSON.stringify(preview) },
  build: { outDir: resolve("dist/client"), emptyOutDir: true },
  server: { host: "127.0.0.1", port: 5173, proxy: { "/api": "http://127.0.0.1:3001" } },
});

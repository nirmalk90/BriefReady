import { build } from "esbuild";
import { readdir, readFile, mkdir, copyFile, writeFile } from "node:fs/promises";
import { join, relative, extname } from "node:path";
const root = "dist/client";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};
async function collect(dir, assets = {}) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      await collect(file, assets);
      continue;
    }
    const ext = extname(file),
      binary = [".woff2", ".ico"].includes(ext);
    assets["/" + relative(root, file).replaceAll("\\", "/")] = {
      type: mime[ext] ?? "application/octet-stream",
      binary,
      content: await readFile(file, binary ? "base64" : "utf8"),
    };
  }
  return assets;
}
await build({
  entryPoints: ["apps/api/src/server.ts"],
  bundle: true,
  packages: "external",
  platform: "node",
  format: "cjs",
  target: "node22",
  outfile: "dist/node/server.cjs",
});
const notices = await Promise.all(
  [
    "react",
    "react-dom",
    "scheduler",
    "lucide-react",
    "zod",
    "@fontsource-variable/inter",
    "tailwindcss",
  ].map(async (name) => {
    const folder = join("node_modules", name),
      license = (await readdir(folder)).find((p) => /^licen[cs]e(?:\.|$)/i.test(p));
    if (!license) throw new Error("License file missing for " + name);
    return name + "\n" + (await readFile(join(folder, license), "utf8"));
  }),
);
await writeFile(join(root, "third-party-notices.txt"), notices.join("\n\n"));
const assets = await collect(root);
await build({
  entryPoints: ["apps/api/src/worker.ts"],
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  minify: true,
  outfile: "dist/server/index.js",
  plugins: [
    {
      name: "site-assets",
      setup(b) {
        b.onResolve({ filter: /^site:assets$/ }, () => ({
          path: "assets",
          namespace: "local-assets",
        }));
        b.onLoad({ filter: /.*/, namespace: "local-assets" }, () => ({
          contents: JSON.stringify(assets),
          loader: "json",
        }));
      },
    },
  ],
});
await mkdir("dist/.openai", { recursive: true });
await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");

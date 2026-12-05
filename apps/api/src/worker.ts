import { createApi, securityHeaders } from "./http";
import { readConfig } from "./config";
import assets from "site:assets";
let route: ReturnType<typeof createApi> | undefined;
export default {
  async fetch(request: Request, env: Record<string, unknown>) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/")) {
      route ??= createApi(readConfig(env));
      return route(request, request.headers.get("cf-connecting-ip") || "anonymous");
    }
    const asset = assets[path === "/" || path === "/review" ? "/index.html" : path];
    if (!asset || !["GET", "HEAD"].includes(request.method))
      return new Response("Page not found", { status: 404, headers: securityHeaders });
    const content = asset.binary
      ? Uint8Array.from(atob(asset.content), (c) => c.charCodeAt(0))
      : asset.content;
    return new Response(request.method === "HEAD" ? null : content, {
      headers: {
        ...securityHeaders,
        "Content-Type": asset.type,
        "Cache-Control": path.startsWith("/assets/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      },
    });
  },
};

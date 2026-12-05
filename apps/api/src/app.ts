import express from "express";
import helmet from "helmet";
import { Readable } from "node:stream";
import { resolve } from "node:path";
import { createApi } from "./http";
import { readConfig, type Config } from "./config";
import type { ProviderCall } from "./providers";

export function createApp(config: Config = readConfig(process.env), provider?: ProviderCall) {
  const app = express(),
    route = createApi(config, provider);
  app.disable("x-powered-by");
  app.use(
    helmet({
      strictTransportSecurity: process.env.NODE_ENV === "production" ? undefined : false,
      contentSecurityPolicy: {
        directives: {
          "upgrade-insecure-requests": process.env.NODE_ENV === "production" ? [] : null,
        },
      },
    }),
  );
  app.use("/api", async (req, res) => {
    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers))
      if (typeof val === "string") headers.set(key, val);
    const proxied = Boolean(process.env.VERCEL || process.env.RENDER);
    const protocol = proxied ? "https" : req.protocol;
    const url = protocol + "://" + (req.get("host") || "localhost") + req.originalUrl;
    const init: RequestInit & { duplex?: "half" } = { method: req.method, headers };
    if (!["GET", "HEAD"].includes(req.method)) {
      init.duplex = "half";
      init.body =
        req.body !== undefined
          ? typeof req.body === "string"
            ? req.body
            : JSON.stringify(req.body)
          : (Readable.toWeb(req) as ReadableStream<Uint8Array>);
    }
    const ip = process.env.VERCEL
      ? req.get("x-vercel-forwarded-for")?.split(",")[0]
      : process.env.RENDER
        ? req.get("x-forwarded-for")?.split(",").at(-1)?.trim()
        : undefined;
    const response = await route(new Request(url, init), ip || req.socket.remoteAddress || "local");
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.status(response.status).send(await response.text());
  });
  const clientDir = resolve("dist/client");
  app.use(express.static(clientDir, { index: false }));
  app.get(["/", "/review"], (_req, res) => res.sendFile(resolve(clientDir, "index.html")));
  return app;
}

import request from "supertest";
import { describe, it, expect, vi } from "vitest";
import { createApp } from "../../apps/api/src/app";
import { readConfig } from "../../apps/api/src/config";
import { providerCall, type ModelOutput } from "../../apps/api/src/providers";
import { analysisSchema } from "../../packages/shared/src/schema";
const config = (extra: Record<string, string> = {}) =>
  readConfig({
    AI_PROVIDER: "openai",
    AI_MODEL: "fixture-model",
    OPENAI_API_KEY: "test-only",
    AI_TIMEOUT_MS: "150",
    ...extra,
  });
const output: ModelOutput = {
  findings: [
    {
      category: "features",
      status: "confirmed",
      intent: "deliverable",
      quotes: ["contact form"],
      question: "",
    },
  ],
};
const source = "Build a website with a contact form.";
describe("Anonymous REST API", () => {
  it("validates a working structured AI response; does not expose credentials", async () => {
    const app = createApp(config(), vi.fn().mockResolvedValue(output));
    const res = await request(app).post("/api/analyze").send({ request: source }).expect(200);
    expect(analysisSchema.parse(res.body).analysisMode).toBe("ai");
    expect(res.text).not.toContain("test-only");
    expect(res.headers["cache-control"]).toBe("no-store");
    const health = await request(app).get("/api/health").expect(200);
    expect(health.body.provider).toBe("openai");
  });
  it.each(["invalid JSON", "unavailable", "fabricated evidence"])(
    "retries %s and uses a real fallback",
    async (kind) => {
      const call = vi.fn();
      if (kind === "invalid JSON") call.mockResolvedValue({ wrong: true });
      else if (kind === "unavailable") call.mockRejectedValue(new Error("secret error"));
      else call.mockResolvedValue({ findings: [{ ...output.findings[0], quotes: ["fiction"] }] });
      const res = await request(createApp(config(), call))
        .post("/api/analyze")
        .send({ request: source })
        .expect(200);
      expect(call).toHaveBeenCalledTimes(2);
      expect(res.body.analysisMode).toBe("rule-based");
      expect(res.text).not.toContain("fiction");
    },
  );
  it("returns a controlled retryable 503 when the fallback is disabled", async () => {
    const res = await request(
      createApp(
        config({ ENABLE_RULE_BASED_FALLBACK: "false" }),
        vi.fn().mockRejectedValue(new Error("private message")),
      ),
    )
      .post("/api/analyze")
      .send({ request: source })
      .expect(503);
    expect(res.body.error.retryable).toBe(true);
    expect(res.text).not.toContain("private message");
  });
  it("validates input, malformed JSON, MIME type and byte caps", async () => {
    const app = createApp(readConfig({ MAX_REQUEST_LENGTH: "32" }));
    for (const body of [
      { request: " " },
      { request: "a".repeat(33) },
      { text: source },
      { request: "Build an app", extra: "x" },
    ])
      await request(app).post("/api/analyze").send(body).expect(400);
    await request(app)
      .post("/api/analyze")
      .set("Content-Type", "application/json")
      .send("{")
      .expect(400);
    await request(app).post("/api/analyze").type("text").send(source).expect(415);
    await request(app)
      .post("/api/analyze")
      .send({ request: "a".repeat(3000) })
      .expect(413);
  });
  it("enforces per-client limits and CORS without logging input", async () => {
    const app = createApp(
      readConfig({ RATE_LIMIT_PER_MINUTE: "1", ALLOWED_ORIGINS: "https://brief.example" }),
    );
    await request(app)
      .post("/api/analyze")
      .set("Origin", "https://other.example")
      .send({ request: source })
      .expect(403);
    await request(app)
      .options("/api/analyze")
      .set("Origin", "https://brief.example")
      .expect("Access-Control-Allow-Origin", "https://brief.example")
      .expect(204);
    await request(app).post("/api/analyze").send({ request: "Build an app" }).expect(200);
    const res = await request(app).post("/api/analyze").send({ request: source }).expect(429);
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
  });
  it("handles method and route errors consistently", async () => {
    const app = createApp(readConfig({}));
    await request(app).get("/api/analyze").expect(405);
    await request(app).get("/api/other").expect(404);
  });
  it("rejects incomplete required configuration on startup", () => {
    expect(() => readConfig({ ENABLE_RULE_BASED_FALLBACK: "false" })).toThrow();
    expect(() => readConfig({ ALLOWED_ORIGINS: "*" })).toThrow();
  });
  it.each(["openai", "gemini"])(
    "sends separate instructions, structured schema and bounded requests to %s",
    async (provider) => {
      const data =
        provider === "openai"
          ? { choices: [{ message: { content: JSON.stringify(output) } }] }
          : { candidates: [{ content: { parts: [{ text: JSON.stringify(output) }] } }] };
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json(data));
      await expect(
        providerCall(fetcher)(
          source,
          config({ AI_PROVIDER: provider, GEMINI_API_KEY: "test-only" }),
        ),
      ).resolves.toEqual(output);
      const [url, init] = fetcher.mock.calls[0];
      expect(String(url)).not.toContain("test-only");
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      const body = JSON.parse(String(init?.body));
      expect(JSON.stringify(body)).toContain("client_request");
      expect(
        provider === "gemini"
          ? body.generationConfig.responseJsonSchema
          : body.response_format.json_schema.strict,
      ).toBeTruthy();
    },
  );
  it("recovers on the one permitted retry", async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce(output);
    const res = await request(createApp(config(), fn))
      .post("/api/analyze")
      .send({ request: source });
    expect(res.body.analysisMode).toBe("ai");
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

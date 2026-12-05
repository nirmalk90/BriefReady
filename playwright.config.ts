import { defineConfig, devices } from "@playwright/test";
const external = process.env.E2E_BASE_URL;
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  reporter: "list",
  workers: 2,
  use: {
    baseURL: external || "http://127.0.0.1:3187",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 960 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: external
    ? undefined
    : {
        command: "node dist/node/server.cjs",
        port: 3187,
        reuseExistingServer: false,
        env: {
          PORT: "3187",
          AI_MODEL: "",
          GEMINI_API_KEY: "",
          OPENAI_API_KEY: "",
          ENABLE_RULE_BASED_FALLBACK: "true",
          RATE_LIMIT_PER_MINUTE: "120",
        },
      },
});

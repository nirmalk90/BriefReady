import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("print output contains the original request and all editable sections", async ({ page }) => {
  await page.goto("/review?sample=bakery");
  await page.getByRole("button", { name: "Analyze Request", exact: true }).click();
  await page.getByRole("heading", { name: "Review overview" }).waitFor();
  await page.emulateMedia({ media: "print" });
  const print = page.getByRole("article", { name: "Printable project review" });
  await expect(print).toBeVisible();
  for (const heading of [
    "Original request",
    "Requirements",
    "Project brief",
    "Deliverables checklist",
    "Client questions",
  ])
    await expect(print.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  const pdf = await page.pdf({ format: "A4" });
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
});
const message =
  "Build a website for our bakery with a contact form. We will send the logo. The design should be modern.";
test("anonymous request to edited, copied, exported and cleared brief", async ({
  page,
  context,
  baseURL,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: new URL(baseURL!).origin,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Clear requirements.");
  await page.getByRole("link", { name: "Analyze a Project Request" }).click();
  await page.evaluate((s) => navigator.clipboard.writeText(s), message);
  await page.getByRole("button", { name: "Paste", exact: true }).click();
  await expect(page.getByLabel("Client message", { exact: true })).toHaveValue(message);
  await page.getByRole("button", { name: "Analyze Request", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Review overview" })).toBeVisible();
  await page.getByRole("button", { name: "Requirements", exact: true }).click();
  await page.getByLabel("Filter by status").selectOption("confirmed");
  await page.getByRole("button", { name: "contact form", exact: true }).first().click();
  await expect(page.locator("[data-testid=original-source] mark")).toHaveText("contact form");
  await page.getByRole("button", { name: "Project Brief", exact: true }).click();
  await page.getByRole("button", { name: "Edit Project overview", exact: true }).click();
  await page.getByLabel("Section content").fill("Client-reviewed bakery brief.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Copy brief", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("Client-reviewed bakery brief.");
  await page.getByRole("button", { name: "Deliverables", exact: true }).click();
  const check = page.getByRole("checkbox").first();
  await check.check();
  await expect(check).toBeChecked();
  await page.getByLabel("New checklist item").fill("Custom handover call");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("User added", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Client Questions", exact: true }).click();
  await page.getByRole("button", { name: "Edit question 1", exact: true }).click();
  await page
    .getByLabel("Question", { exact: true })
    .fill("Which date works for the final handover?");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Copy client message" }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("Which date works for the final handover?");
  await page.getByRole("button", { name: "Export review" }).click();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Markdown" }).click();
  const file = await downloaded;
  expect(await readFile((await file.path())!, "utf8")).toContain("Client-reviewed bakery brief");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Reset session" }).click();
  await page.getByRole("button", { name: "Clear session", exact: true }).click();
  await expect(page.getByLabel("Client message", { exact: true })).toHaveValue("");
  await expect(page.getByText("Your review will appear here")).toBeVisible();
  expect(errors).toEqual([]);
});
test("sample, input validation and network recovery", async ({ page }) => {
  await page.goto("/review?sample=fitness");
  await expect(page.getByLabel("Sample request")).toHaveValue("fitness");
  await page.getByRole("button", { name: "Clear text" }).click();
  await page.getByRole("button", { name: "Analyze Request", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Enter between");
  await page.getByLabel("Sample request").selectOption("portfolio");
  await page.route("**/api/analyze", (r) => r.abort());
  await page.getByRole("button", { name: "Analyze Request", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Could not reach");
  await page.unroute("**/api/analyze");
  await page.getByRole("button", { name: "Analyze Request", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Review overview" })).toBeVisible();
});
test("keyboard entry, clipboard denial and safe source rendering", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        readText: async () => {
          throw new Error("denied");
        },
      },
    }),
  );
  await page.goto("/review");
  await page.getByRole("button", { name: "Paste", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Paste directly");
  const source = page.getByLabel("Client message", { exact: true });
  await expect(source).toBeFocused();
  await source.fill("Build a website. Example markup: <strong>bread</strong>.");
  await page.getByRole("button", { name: "Analyze Request", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("original-source")).toContainText("<strong>bread</strong>");
  await expect(page.getByTestId("original-source").locator("strong")).toHaveCount(0);
});

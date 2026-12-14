import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function choose(page: Page) {
  await page.goto("/");
  const search = page.getByRole("combobox");
  await search.fill("Indianapolis");
  await expect(page.getByRole("option").first()).toBeVisible();
  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(page.locator(".days article")).toHaveCount(5);
}
test("keyboard search, persistence, edit, both exports and confirmed delete", async ({
  page,
}) => {
  await choose(page);
  await page.getByRole("button", { name: "°C" }).click();
  await expect(page.locator(".now strong")).toHaveText("20°C");
  await page.getByText("Save request", { exact: true }).click();
  await expect(page.getByText("Request saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "°C" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByText("View report").first().click();
  await page.getByText("Edit", { exact: true }).click();
  await page.getByLabel("Start date").fill("2025-01-01");
  await page.getByLabel("End date").fill("2025-01-02");
  await page.getByText("Save changes").click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(2);
  for (const format of ["CSV", "JSON"]) {
    const download = page.waitForEvent("download");
    await page.getByText("Download " + format).click();
    const body = await readFile(await (await download).path(), "utf8");
    if (format === "JSON")
      expect(JSON.parse(body).daily[1]).toMatchObject({
        date: "2025-01-02",
        meanC: 15,
      });
    else expect(body).toContain('"2025-01-02",10,20,15,"historical"');
  }
  await page.getByText("Delete", { exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByText("Delete", { exact: true }).click();
  await page.getByText("Confirm delete").click();
  await expect(page.getByText("Request deleted.")).toBeVisible();
});
test("denied location and optional air outage leave weather usable", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition(_: unknown, deny: (v: { code: number }) => void) {
          deny({ code: 1 });
        },
      },
    }),
  );
  await page.route("**/api/air-quality?*", (r) =>
    r.fulfill({ status: 503, json: { error: { message: "Unavailable" } } }),
  );
  await choose(page);
  await expect(page.getByText("Retry air quality")).toBeVisible();
  await page.getByText("Use my location").click();
  await expect(page.getByText(/Location access denied/)).toBeVisible();
  await expect(page.getByText("Save request", { exact: true })).toBeEnabled();
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
test("location success and weather retry", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 40, longitude: -86 });
  await page.route(
    "**/api/weather?*",
    (r) =>
      r.fulfill({ status: 504, json: { error: { message: "Timed out" } } }),
    { times: 1 },
  );
  await page.goto("/");
  await page.getByText("Use my location").click();
  await expect(page.getByText(/Timed out/)).toBeVisible();
  await page.getByText("Retry", { exact: true }).click();
  await expect(page.locator(".days article")).toHaveCount(5);
});
test("a superseded forecast cannot replace a newer destination", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/weather?*", async (route) => {
    if (route.request().url().includes("Indianapolis")) await hold;
    await route.continue();
  });
  await page.goto("/");
  const field = page.getByRole("combobox");
  await field.fill("Indianapolis");
  const started = page.waitForRequest("**/api/weather?*");
  await page.getByRole("option").first().click();
  await started;
  await field.fill("Tokyo");
  await page.getByRole("option").first().click();
  await expect(page.locator(".heading h2")).toContainText("Tokyo");
  release();
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".heading h2")).toContainText("Tokyo");
});
test("invalid mutations and missing reports have explicit statuses", async ({
  request,
}) => {
  const base = "/api/weather-requests";
  expect(
    (
      await request.post(base, {
        data: {
          input: { kind: "coordinates", latitude: 91, longitude: 0 },
          startDate: "2025-01-01",
          endDate: "2025-01-03",
        },
      })
    ).status(),
  ).toBe(400);
  expect((await request.get(base + "/bad-id")).status()).toBe(400);
  expect(
    (
      await request.get(base + "/12345678-1234-4234-8234-123456789abc")
    ).status(),
  ).toBe(404);
  expect((await request.get(base + "?page=0")).status()).toBe(400);
  expect((await request.get("/api/health")).status()).toBe(200);
});

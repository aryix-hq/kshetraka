import { expect, test } from "@playwright/test";

test("Cross-browser smoke: explore canvas renders and serves pre-generated audio", async ({ page, request }) => {
  await page.goto("/explore?theme=polities-1953&story=1");
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(200);
  expect(box?.height ?? 0).toBeGreaterThan(200);

  await expect(page.getByText(/Part A States/i)).toBeVisible();

  const manifestRes = await request.get("/data/media-manifest.json");
  expect(manifestRes.status()).toBe(200);
  const manifest = (await manifestRes.json()) as {
    localAudio: Array<{ path: string; mime: string }>;
  };
  expect(manifest.localAudio.length).toBeGreaterThan(2000);
  const sampleRes = await request.head(manifest.localAudio[0].path);
  expect(sampleRes.status()).toBe(200);

  // Verify GTM-PZWKHGGG tag, Consent Mode v2 defaults, and SPA page_view event
  const gtmSrc = await page.locator('script[src*="googletagmanager.com/gtm.js"]').getAttribute("src");
  expect(gtmSrc).toContain("id=GTM-PZWKHGGG");
  const dlCheck = await page.evaluate(() => {
    const dl = (window as unknown as { dataLayer?: Array<Record<string, unknown>> }).dataLayer ?? [];
    const hasGtmStart = dl.some((e) => e && typeof e === "object" && e.event === "gtm.js");
    const hasPageView = dl.some((e) => e && typeof e === "object" && e.event === "page_view");
    const consentEntry = dl.find((e) => e && (e as unknown as unknown[])[0] === "consent") as
      | unknown[]
      | undefined;
    const consentCfg = consentEntry?.[2] as Record<string, string> | undefined;
    return {
      hasGtmStart,
      hasPageView,
      analyticsStorage: consentCfg?.analytics_storage,
      adStorage: consentCfg?.ad_storage
    };
  });
  expect(dlCheck.hasGtmStart).toBe(true);
  expect(dlCheck.hasPageView).toBe(true);
  expect(dlCheck.analyticsStorage).toBe("granted");
  expect(dlCheck.adStorage).toBe("denied");
});

test("gi-tags state-default region drawer renders without crashing or audio shard 404", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const audioShard = page.waitForResponse((r) => r.url().includes("/data/audio/gi-tags.json"));
  await page.goto("/explore?region=IN-29-557&theme=gi-tags");
  expect((await audioShard).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Bijapur" })).toBeVisible();
  await expect(page.getByText(/GI-tagged heritage hub/i)).toBeVisible();
  expect(errors).toEqual([]);
});

test("Landing hero 4-stop SVG era preview switches cleanly with 200 responses", async ({ page, request }) => {
  await page.goto("/");
  const preview = page.locator('aside[aria-label="Quick era preview switcher"] img');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute("src", "/hero/polities-1947.svg");

  for (const year of ["300", "1526", "1947", "2026"]) {
    const res = await request.get(`/hero/polities-${year}.svg`);
    expect(res.status()).toBe(200);
    const body = await res.body();
    expect(body.byteLength).toBeLessThan(100 * 1024);
  }

  await page.getByRole("button", { name: "2026", exact: true }).first().click();
  await expect(preview).toHaveAttribute("src", "/hero/polities-2026.svg");
  await expect(page.getByRole("button", { name: /Open 2026 in Map/i })).toBeVisible();
});

test("Era Compare toggle highlights changed districts and swaps eras", async ({ page }) => {
  await page.goto("/explore?theme=polities-1947");
  const compareBtn = page.getByRole("button", { name: "Compare", exact: true });
  await expect(compareBtn).toBeVisible();
  await compareBtn.click();

  const status = page.getByRole("status", { name: "Era comparison summary" });
  await expect(status).toBeVisible();
  await expect(status).toContainText(/1947 vs 2026/);
  const statusText = (await status.textContent()) ?? "";
  const match = statusText.match(/(\d+)\s+districts changed/);
  expect(match).not.toBeNull();
  const changedCount = Number(match?.[1] ?? 0);
  expect(changedCount).toBeGreaterThan(100);
  expect(changedCount).toBeLessThan(641);

  await page.getByRole("button", { name: "Swap", exact: true }).click();
  await expect(status).toContainText(/2026 vs 1947/);

  await page.getByRole("button", { name: "Exit compare mode" }).click();
  await expect(status).toBeHidden();
});

test("MCP docs advertise rank_districts and open CSV exports return 200", async ({ page, request }) => {
  await page.goto("/mcp");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Available Tools (5)")).toBeVisible();
  await expect(dialog.getByText("rank_districts")).toBeVisible();
  await expect(dialog.getByText("Open Data Downloads (CSV & JSON)")).toBeVisible();

  for (const csvPath of ["/data/exports/catalog.csv", "/data/exports/gi-tags.csv", "/data/exports/unesco-heritage.csv"]) {
    const res = await request.get(csvPath);
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text.split("\n").length).toBeGreaterThan(20);
  }
});

test("Phase 4 crosswalk alias search resolves modern district name and shows drawer badge", async ({ page }) => {
  await page.goto("/explore");
  await page.getByRole("button", { name: "Open unified search" }).click();
  const input = page.getByLabel("Search districts, themes, polities, or queries");
  await input.fill("Yadadri Bhuvanagiri");
  const hit = page.getByRole("option").filter({ hasText: "Yadadri Bhuvanagiri" }).first();
  await expect(hit).toBeVisible();
  await hit.click();
  await expect(page.getByText(/Post-2011:.*Yadadri Bhuvanagiri/i)).toBeVisible();
});

test("Phase 5 Quiz topic filter pills switch question sets cleanly", async ({ page }) => {
  await page.goto("/quiz");
  await expect(page.getByRole("group", { name: "Quiz topic filter" })).toBeVisible();
  await page.getByRole("button", { name: "Heritage & GI", exact: true }).click();
  await expect(page.getByRole("button", { name: "Heritage & GI", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Polities & History", exact: true }).click();
  await expect(page.getByRole("button", { name: "Polities & History", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("Study Notes directory, UNESCO Ajanta note page, and drawer link work", async ({ page }) => {
  await page.goto("/notes");
  await expect(page.getByRole("heading", { name: /Study Notes/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ajanta Caves/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Kaziranga National Park/i })).toBeVisible();

  await page.goto("/notes/unesco-heritage/ajanta-caves");
  await expect(page.getByRole("heading", { name: "Ajanta Caves" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Print / Save as PDF" })).toBeVisible();
  await expect(page.getByText(/NOT TESTED AS MODERN HISTORICAL FACT/i)).toBeVisible();

  await page.goto("/explore?theme=unesco-heritage&region=IN-27-515");
  await expect(page.getByRole("link", { name: /Read Study Notes \/ PDF/i })).toBeVisible();
});

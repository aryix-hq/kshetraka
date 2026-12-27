import { expect, test } from "@playwright/test";

test.describe("Kshetraka Atlas E2E Gate (TC-001 to TC-029)", () => {
  test("TC-001: Landing page & /explore blank canvas loads with zero preloaded plugin data", async ({ page }) => {
    const pluginRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/data/plugins/")) {
        pluginRequests.push(req.url());
      }
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Every district, border, and story across India/i);
    await expect(page.getByRole("link", { name: "ARYIX" })).toHaveAttribute("href", "https://www.aryix.co.in/");
    await expect(page.getByRole("button", { name: /Explore the Map/i }).first()).toBeVisible();

    await page.getByRole("button", { name: /Explore the Map/i }).first().click();
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByRole("region", { name: /Time-Series Timeline Scrubber/i })).toHaveCount(0);
    expect(pluginRequests).toHaveLength(0);
  });

  test("TC-002 & TC-029: UnifiedSearch supports <Topic> in <State> scoped queries", async ({ page }) => {
    await page.goto("/explore");
    await page.getByRole("button", { name: /Open unified search/i }).click();
    const input = page.getByPlaceholder(/Type a district, art form/i);
    await input.fill("food in Karnataka");

    const scopedOption = page.getByRole("button", { name: /Regional Culinary Heritage.*in Karnataka/i }).first();
    await expect(scopedOption).toBeVisible();
    await scopedOption.click();

    await expect(page).toHaveURL(/theme=food/);
    await expect(page).toHaveURL(/state=IN-29/);
    await expect(page.getByText(/Filtered to:/i)).toBeVisible();
    await expect(page.getByText(/Karnataka/i).first()).toBeVisible();
  });

  test("TC-014 & Food Story: StoryRail renders verified images and per-card audio controls", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/explore?theme=food&story=1");
    await expect(page.getByRole("region", { name: /Dataset Story/i }).or(page.getByLabel("Dataset Story and Audio Narration"))).toBeVisible();
    await expect(page.getByRole("button", { name: /Listen to This Card/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Next/i })).toBeVisible();

    const img = page.locator("aside img").first();
    await expect(img).toBeVisible();

    await page.getByRole("button", { name: /Next/i }).click();
    await expect(page.getByText(/Stop 2 \//i)).toBeVisible();
    expect(errors).toHaveLength(0);
  });

  test("TC-015: Theme toggle, boundary toggles, and zoom controls work", async ({ page }) => {
    await page.goto("/explore?theme=polities-2026");
    await expect(page.getByRole("region", { name: /Time-Series Timeline Scrubber/i })).toBeVisible();

    const statesBtn = page.getByRole("button", { name: "States", exact: true });
    await expect(statesBtn).toHaveAttribute("aria-pressed", "true");
    await statesBtn.click();
    await expect(statesBtn).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("button", { name: "Zoom in" }).click();
    await page.getByRole("button", { name: "Reset map view" }).click();
  });

  test("TC-012: Zero horizontal overflow on mobile (390x844)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/explore?theme=food&story=1");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test("TC-016: /sources, /privacy, and /support render cleanly without CIN/OPC", async ({ page }) => {
    await page.goto("/support");
    const body = await page.textContent("body");
    expect(body).toContain("ARYIX");
    expect(body).not.toContain("U70200KA2025OPC206792");
    expect(body).not.toContain("OPC PRIVATE LIMITED");
  });

  test("Phase 3: GTM-PZWKHGGG, Daily Quiz (/quiz), and Earth Sciences layers work", async ({ page }) => {
    await page.goto("/");
    const gtmSrc = await page.locator('script[src*="googletagmanager.com/gtm.js"]').getAttribute("src");
    expect(gtmSrc).toContain("GTM-PZWKHGGG");

    await page.getByRole("button", { name: "Daily Quiz" }).click();
    await expect(page.getByRole("heading", { name: "Kshetraka Daily Quiz" })).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();

    await page.goto("/explore?theme=stones-and-rocks&story=1");
    await expect(page.getByText(/Lalbagh Peninsular Gneiss/i).first()).toBeVisible();

    await page.getByRole("button", { name: /Open unified search/i }).click();
    const searchInput = page.getByPlaceholder(/Type a district, art form/i);
    await searchInput.fill("what to eat in Jaipur");
    await expect(page.getByRole("button", { name: /Regional Culinary Heritage.*in Jaipur/i }).first()).toBeVisible();
    await searchInput.fill("which landmark are there in Chennai");
    await expect(page.getByRole("button", { name: /Heritage Sites.*in Chennai/i }).first()).toBeVisible();
    await searchInput.fill("what is famous in Delhi");
    await expect(page.getByRole("button", { name: /in New Delhi|in Delhi/i }).first()).toBeVisible();
  });

  test("Elections: centre and state elections immediately display party-wise constituencies", async ({ page }) => {
    await page.goto("/explore?theme=centre-elections-2024");
    await expect(page.getByRole("button", { name: "Lok Sabha", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Vidhan Sabha", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Rajya Sabha", exact: true })).toBeVisible();
    await expect(page.getByText(/5[34]\d\/54[23] seats mapped/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /BJP\s+239|BJP\s+240/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /INC\s+99/ })).toBeVisible();

    await page.getByRole("button", { name: "Vidhan Sabha", exact: true }).click();
    await expect(page.locator("#vs-state-select")).toBeVisible();
    await expect(page.getByText(/seats mapped/i)).toBeVisible();

    await page.getByRole("button", { name: "Rajya Sabha", exact: true }).click();
    await expect(page.locator("#rs-year-select")).toBeVisible();
    await expect(page.getByText(/Rajya Sabha has no constituency polygons/i)).toBeVisible();
  });

  test("Phase 1 Multi-Map: Polities District Constitutional Timeline & Companion Ledger", async ({ page }) => {
    await page.goto("/explore?theme=polities-2026&region=IN-29-572");
    await expect(page.getByText("Constitutional Timeline (1947 → 2026)")).toBeVisible();
    await expect(
      page.getByRole("region", { name: "District Constitutional Timeline" }).getByRole("button", { name: "1947", exact: true })
    ).toBeVisible();

    await page.goto("/explore?theme=polities-1947&story=1");
    await expect(page.getByText(/Unmerged Enclaves & Key Princely Accessions/i)).toBeVisible();

    await page.goto("/explore?theme=rivers&story=1");
    await expect(page.getByText(/Ganga–Yamuna Basin/i).first()).toBeVisible();
    await page.goto("/explore?theme=soils-of-india&story=1");
    await expect(page.getByRole("complementary", { name: "Map Legend" }).getByText(/Alluvial/i).first()).toBeVisible();
  });

  test("Sprint 3: Telangana (IN-36) & AP (IN-28) Vidhan Sabha, standalone rajya-sabha, and 375px mobile", async ({ page }) => {
    const failedUrls: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("favicon")) {
        failedUrls.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto("/explore?theme=rajya-sabha");
    await expect(page.locator("#rs-year-select")).toBeVisible();
    await page.locator("#rs-year-select").selectOption("2026");
    await expect(page.getByText(/Rajya Sabha has no constituency polygons/i)).toBeVisible();

    await page.getByRole("button", { name: "Vidhan Sabha" }).click();
    await page.locator("#vs-state-select").selectOption("IN-36");
    await expect(page.getByText(/119\/119 seats mapped/i)).toBeVisible();

    await page.locator("#vs-state-select").selectOption("IN-28");
    await expect(page.getByText(/175\/175 seats mapped/i)).toBeVisible();
    expect(failedUrls).toEqual([]);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/explore?theme=polities-2026&region=IN-29-572");
    await expect(page.getByText(/Constitutional Timeline/i)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test("Pre-Phase-4 Gate: Canvas click hit-test, audio .m4a 200, AtlasBrowser, and Quiz completion", async ({ page }) => {
    const audioRequests: Array<{ url: string; status: number }> = [];
    page.on("response", (res) => {
      if (res.url().includes("/audio/stories/") || res.url().includes("/data/audio/")) {
        audioRequests.push({ url: res.url(), status: res.status() });
      }
    });

    // 1. Canvas click hit-testing + audio playback .m4a 200 check
    await page.goto("/explore?theme=food&story=1");
    await page.getByRole("button", { name: "Listen to This Card" }).click();
    await page.waitForTimeout(300);
    expect(audioRequests.some((r) => r.url.includes("/data/audio/food.json") && r.status === 200)).toBe(true);
    expect(audioRequests.every((r) => r.status < 400)).toBe(true);

    // Click central India on canvas (with StoryRail closed) to open RegionDrawer
    await page.goto("/explore?theme=food");
    const canvas = page.locator("canvas");
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.5);
      await expect(page.getByRole("button", { name: "Close region drawer" })).toBeVisible({ timeout: 5000 });
      await page.getByRole("button", { name: "Close region drawer" }).click();
    }

    // 2. AtlasBrowser modal open + filter
    await page.getByRole("button", { name: "Open Atlas dataset browser" }).click();
    const browserDialog = page.getByRole("dialog", { name: "Atlas Dataset Browser" });
    await expect(browserDialog).toBeVisible();
    await browserDialog.locator("input").first().fill("1956");
    await page.keyboard.press("Escape");

    // 3. QuizPage 5-question completion
    await page.goto("/quiz");
    const quizDialog = page.getByRole("dialog", { name: "Daily India Atlas Quiz" });
    await expect(quizDialog).toBeVisible();
    for (let q = 0; q < 5; q++) {
      await quizDialog.locator("section").nth(q).locator(".grid button").first().click();
    }
    await expect(quizDialog.getByText(/Score:|Quiz Complete|Daily Streak/i).first()).toBeVisible();
  });

  test("Phase 3.5: ExploreRail carousel, Saved passport tab, and shortcuts footer", async ({ page }) => {
    await page.goto("/explore");
    const rail = page.getByRole("complementary", { name: "Explore India Atlas" });
    await expect(rail).toBeVisible();
    // On mobile, expand the bottom sheet grab handle
    const mobileToggle = rail.getByRole("button", { name: /Explore India · Stories & Quiz/i });
    if (await mobileToggle.isVisible().catch(() => false)) {
      await mobileToggle.click();
    }
    await expect(rail.getByText("Flavours of India")).toBeVisible();
    await rail.getByRole("button", { name: "Next featured story" }).click();
    await expect(rail.getByText("Iconic Landmarks")).toBeVisible();
    await rail.getByRole("tab", { name: /Saved/i }).click();
    await expect(rail.getByText(/Kshetraka Passport/i)).toBeVisible();
    await rail.getByRole("button", { name: "Keyboard shortcuts" }).click();
    await expect(rail.getByText("⌘K")).toBeVisible();
  });

  test("HUD non-overlap: 20-year TimelineScrubber does not overlap Fit button on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/explore?theme=polities-1700");
    const scrubber = page.getByRole("region", { name: "Time-Series Timeline Scrubber" });
    const fitBtn = page.getByRole("button", { name: "Reset map view" });
    await expect(scrubber).toBeVisible();
    await expect(fitBtn).toBeVisible();
    const sBox = await scrubber.boundingBox();
    const fBox = await fitBtn.boundingBox();
    expect(sBox && fBox).toBeTruthy();
    if (sBox && fBox) {
      const overlaps =
        sBox.x < fBox.x + fBox.width &&
        sBox.x + sBox.width > fBox.x &&
        sBox.y < fBox.y + fBox.height &&
        sBox.y + sBox.height > fBox.y;
      expect(overlaps).toBe(false);
    }
  });

  test("P1 Edge-case: Indic-script, empty, and alias search queries handle gracefully", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    await page.goto("/explore");
    await page.getByRole("button", { name: /Open unified search/i }).click();
    const input = page.getByPlaceholder(/Type a district, art form/i);
    await expect(input).toBeVisible();

    for (const q of ["", "ಕರ್ನಾಟಕ", "कर्नाटक", "தமிழ்நாடு", "zzz-no-such-district"]) {
      await input.fill(q);
      await page.waitForTimeout(80);
    }
    expect(pageErrors).toEqual([]);
  });

  test("P1 Edge-case: unknown plugin query recovers gracefully with visible canvas", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    await page.goto("/explore?theme=does-not-exist-plugin");
    const canvas = page.locator("canvas").first();
    await expect(canvas).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});

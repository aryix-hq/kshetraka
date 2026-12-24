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
});

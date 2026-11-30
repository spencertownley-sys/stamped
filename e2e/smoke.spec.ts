import { expect, test } from "@playwright/test";

test("marks a country from the list and the count updates everywhere", async ({ page }) => {
  await page.goto("/list");
  await page.getByRole("button", { name: "Visited: France" }).click();
  await expect(page.getByRole("link", { name: /1 of 195 countries visited/ })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1 of 195 countries");
  await page.goto("/passport");
  await expect(page.getByRole("button", { name: /France/ })).toBeVisible();
});

test("search opens the detail sheet and saves a year and rating", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox").fill("Japan");
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Japan" });
  await sheet.getByRole("button", { name: "Visited" }).click();
  await sheet.getByLabel("First visit (year)").fill("2019");
  await sheet.getByRole("radio", { name: "4 stars" }).click();
  await page.keyboard.press("Escape");
  await page.goto("/timeline");
  await expect(page.getByText("1 countries by 2019")).toBeVisible();
});

test("swipe deck responds to the keyboard", async ({ page }) => {
  await page.goto("/swipe");
  const first = await page.getByRole("article").getAttribute("aria-label");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("article")).not.toHaveAttribute("aria-label", first!);
  await expect(page.getByRole("link", { name: /1 of 195 countries visited/ })).toBeVisible();
});

test("share links round-trip into compare", async ({ page }) => {
  await page.goto("/list");
  await page.getByRole("button", { name: "Visited: Peru" }).click();
  if ((page.viewportSize()?.width ?? 1000) < 640) {
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("button", { name: "Share my map" }).click();
  } else {
    await page.getByRole("banner").getByRole("button", { name: "Share" }).click();
  }
  const link = await page.getByLabel(/Share link/).inputValue();
  expect(link).toContain("/p#");
  await page.goto(link);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1 of 195 countries");
});

test("country guide pages are server-rendered for search engines", async ({ request }) => {
  const res = await request.get("/countries/iceland");
  expect(res.status()).toBe(200);
  const html = (await res.text()).replace(/<!-- -->/g, "");
  expect(html).toContain("Best time to visit Iceland");
  expect(html).toContain('"@type":"Country"');
});

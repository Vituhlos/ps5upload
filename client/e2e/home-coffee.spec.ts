import { expect, test } from "@playwright/test";

// Thank you is beside the greeting on a phone's Home, and in Help on a wide window. It leads to
// Help › Thank you, where the Ko-fi button is.

for (const [name, width, where, path] of [["desktop", 1280, "Help", "/faq"], ["phone", 390, "Home", "/"]] as const)
  test(`${where} shows Thank you (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      window.localStorage.setItem("ps5upload.host", "192.0.2.100");
      window.localStorage.setItem(
        "ps5upload.roster.v1",
        JSON.stringify({ profiles: [{ id: "a", name: "PS5", host: "192.0.2.100" }], active_id: "a" }),
      );
      (window as unknown as { __opened: string[] }).__opened = [];
      window.open = ((url: string) => {
        (window as unknown as { __opened: string[] }).__opened.push(url);
        return null;
      }) as typeof window.open;
    });
    await page.route(
      (u) => u.pathname.startsWith("/api/"),
      (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{\"error\":\"down\"}" }),
    );
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const main = page.getByRole("main");
    const coffee = main
      .getByRole("button", { name: "Thanks & Support" })
      .or(main.locator('a[href="/thanks"]'))
      .first();
    await expect(coffee).toBeVisible({ timeout: 30_000 });
    await coffee.click();
    await expect(page.getByTestId("thanks")).toBeVisible();
    await page.getByTestId("thanks").getByRole("button", { name: "Coffee or tokens" }).click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __opened: string[] }).__opened))
      .toEqual(["https://ko-fi.com/B0B81S0WUA"]);
  });

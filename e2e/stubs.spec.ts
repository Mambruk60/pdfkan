import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor } from "./helpers";

const STUBS: Array<[string, string]> = [
  ["/#/protect", "Protect PDF"],
  ["/#/unlock", "Unlock PDF"],
  ["/#/signature", "Signature"],
  ["/#/extract-images", "Extract Images"],
];

for (const [route, title] of STUBS) {
  test(`${title} stub is honest and error-free`, async ({ page }) => {
    const errors = monitor(page);
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(title) })).toBeVisible();
    await expect(page.getByText("Not built yet")).toBeVisible();
    expectNoErrors(errors);
  });
}

test("unknown route shows a not-found page", async ({ page }) => {
  await page.goto("/#/does-not-exist");
  await expect(page.getByRole("heading", { name: "Page not found." })).toBeVisible();
});

import { expect, test } from "@playwright/test";

test.describe("sign in", () => {
  test("empty form shows what's missing", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.getByText(/valid email/i)).toBeVisible();
    await expect(page.getByText(/password is required/i)).toBeVisible();
  });

  test("an unknown account is refused, and the page stays on sign in", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("name@example.com").fill(`nobody-${Date.now()}@example.com`);
    await page.getByPlaceholder("Enter your password").fill("Wrong1!password");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("sign up", () => {
  test("the button stays off until the password meets every rule", async ({ page }) => {
    let signupCalled = false;
    page.on("request", (request) => {
      if (request.url().includes("/api/auth/signup")) signupCalled = true;
    });
    await page.goto("/signup");
    const button = page.getByRole("button", { name: /create account/i });

    await page.getByPlaceholder("First name").fill("Test");
    await page.getByPlaceholder("Last name").fill("Member");
    await page.getByPlaceholder("name@example.com").fill("someone@example.com");
    await page.getByPlaceholder("Create a strong password").fill("weak");
    await page.getByRole("checkbox").first().check();
    await expect(button).toBeDisabled();

    await page.getByPlaceholder("Create a strong password").fill("Strong1!pass");
    await expect(button).toBeEnabled();
    // Nothing is sent: the test never submits, so no account is made.
    expect(signupCalled).toBe(false);
  });
});

test.describe("admin sign in", () => {
  test("shows its own sign-in form", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.locator("#admin-email")).toBeVisible();
    await expect(page.locator("#admin-password")).toBeVisible();
  });
});

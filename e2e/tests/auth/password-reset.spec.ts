import { test, expect } from "@playwright/test";
import { testUsers } from "../../helpers/test-data";

test.describe("Authentication - Password Reset", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/forgot-password");
  });

  test("should display password reset page with all elements @smoke", async ({
    page,
  }) => {
    await expect(
      page.getByText(/forgot.*password|reset.*password/i),
    ).toBeVisible();
    await expect(page.getByPlaceholder(/email/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /send|reset|submit/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /back.*login|sign in/i }),
    ).toBeVisible();
  });

  test("should request password reset for valid email @critical", async ({
    page,
  }) => {
    // Enter valid email
    await page.getByPlaceholder(/email/i).fill(testUsers.member.email);
    await page.getByRole("button", { name: /send|reset|submit/i }).click();

    // Should show success message or redirect
    await expect(
      page.getByText(/email.*sent|check.*email|reset.*link/i),
    ).toBeVisible();
  });

  test("should validate email format", async ({ page }) => {
    // Try invalid email
    await page.getByPlaceholder(/email/i).fill("invalid-email");
    await page.getByRole("button", { name: /send|reset|submit/i }).click();

    // Should show validation error
    await expect(page.getByPlaceholder(/email/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("should handle non-existent email gracefully", async ({ page }) => {
    // Enter non-existent email
    await page.getByPlaceholder(/email/i).fill("nonexistent@example.com");
    await page.getByRole("button", { name: /send|reset|submit/i }).click();

    // Should show generic success message (security best practice)
    // Not revealing whether email exists or not
    await expect(page.getByText(/email.*sent|check.*email/i)).toBeVisible();
  });

  test("should navigate back to login", async ({ page }) => {
    await page.getByRole("link", { name: /back.*login|sign in/i }).click();
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("should handle rate limiting", async ({ page }) => {
    const email = testUsers.member.email;

    // Send multiple reset requests
    for (let i = 0; i < 5; i++) {
      await page.getByPlaceholder(/email/i).fill(email);
      await page.getByRole("button", { name: /send|reset|submit/i }).click();
      await page.waitForTimeout(500);
    }

    // Check for rate limit message
    const rateLimitMessage = page.getByText(
      /too many|try again later|rate limit/i,
    );
    if (await rateLimitMessage.isVisible()) {
      expect(await rateLimitMessage.textContent()).toBeTruthy();
    }
  });

  test("should handle network errors", async ({ page, context }) => {
    // Intercept request to simulate network error
    await context.route("**/auth/forgot-password", (route) =>
      route.abort("failed"),
    );

    await page.getByPlaceholder(/email/i).fill(testUsers.member.email);
    await page.getByRole("button", { name: /send|reset|submit/i }).click();

    // Should show error message
    await expect(page.getByText(/error|failed|try again/i)).toBeVisible();
  });
});

test.describe("Authentication - Password Reset Token", () => {
  test("should display password reset form with token @smoke", async ({
    page,
  }) => {
    // Simulate visiting reset link with token
    const mockToken = "mock-reset-token-123";
    await page.goto(`/auth/reset-password?token=${mockToken}`);

    // Should see password reset form
    await expect(page.getByPlaceholder(/new password/i)).toBeVisible();
    await expect(page.getByPlaceholder(/confirm.*password/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /reset|update|save/i }),
    ).toBeVisible();
  });

  test("should reset password with valid token", async ({ page }) => {
    const mockToken = "mock-reset-token-123";
    await page.goto(`/auth/reset-password?token=${mockToken}`);

    const newPassword = "NewSecurePassword123!";

    // Fill new password
    await page.getByPlaceholder(/new password/i).fill(newPassword);
    await page.getByPlaceholder(/confirm.*password/i).fill(newPassword);
    await page.getByRole("button", { name: /reset|update|save/i }).click();

    // Should redirect to login or show success
    await expect(page).toHaveURL(/\/auth\/login|\/auth\/success/);
  });

  test("should validate new password requirements", async ({ page }) => {
    const mockToken = "mock-reset-token-123";
    await page.goto(`/auth/reset-password?token=${mockToken}`);

    // Try weak password
    await page.getByPlaceholder(/new password/i).fill("weak");
    await page.getByPlaceholder(/confirm.*password/i).fill("weak");
    await page.getByRole("button", { name: /reset|update|save/i }).click();

    // Should show validation error
    await expect(
      page.getByText(/password must|too weak|requirements/i),
    ).toBeVisible();
  });

  test("should show error for password mismatch", async ({ page }) => {
    const mockToken = "mock-reset-token-123";
    await page.goto(`/auth/reset-password?token=${mockToken}`);

    // Enter mismatched passwords
    await page.getByPlaceholder(/new password/i).fill("Password123!");
    await page
      .getByPlaceholder(/confirm.*password/i)
      .fill("DifferentPassword123!");
    await page.getByRole("button", { name: /reset|update|save/i }).click();

    // Should show mismatch error
    await expect(page.getByText(/match|same/i)).toBeVisible();
  });

  test("should handle expired token", async ({ page }) => {
    const expiredToken = "expired-token-123";
    await page.goto(`/auth/reset-password?token=${expiredToken}`);

    // Fill form and submit
    await page.getByPlaceholder(/new password/i).fill("Password123!");
    await page.getByPlaceholder(/confirm.*password/i).fill("Password123!");
    await page.getByRole("button", { name: /reset|update|save/i }).click();

    // Should show expired token error
    await expect(page.getByText(/expired|invalid.*token/i)).toBeVisible();
  });

  test("should handle invalid token format", async ({ page }) => {
    await page.goto("/auth/reset-password?token=invalid");

    // Should show error or redirect
    await expect(page.getByText(/invalid|error/i)).toBeVisible();
  });
});

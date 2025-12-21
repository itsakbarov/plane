import { test, expect } from "@playwright/test";
import { generateTestData } from "../../helpers/test-data";

test.describe("Authentication - Sign Up", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/auth/sign-up");
  });

  test("should display signup page with all elements @smoke", async ({
    page,
  }) => {
    // Verify all signup elements are visible
    await expect(page.getByPlaceholder(/email/i)).toBeVisible();
    await expect(page.getByPlaceholder(/password/i)).toBeVisible();
    await expect(page.getByPlaceholder(/confirm password/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /sign up/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();
  });

  test("should sign up successfully with valid data @critical", async ({
    page,
  }) => {
    const userData = generateTestData.user();

    // Fill signup form
    await page.getByPlaceholder(/email/i).fill(userData.email);
    await page
      .getByPlaceholder(/^password/i)
      .first()
      .fill(userData.password);
    await page.getByPlaceholder(/confirm password/i).fill(userData.password);

    // Submit form
    await page.getByRole("button", { name: /sign up/i }).click();

    // Verify successful signup - should either redirect or show success message
    await expect(page).toHaveURL(/\/(?!auth)|\/onboarding/);
  });

  test("should show error for existing email", async ({ page }) => {
    // Use an email that likely exists
    await page.getByPlaceholder(/email/i).fill("admin@plane.so");
    await page
      .getByPlaceholder(/^password/i)
      .first()
      .fill("Password123!");
    await page.getByPlaceholder(/confirm password/i).fill("Password123!");

    await page.getByRole("button", { name: /sign up/i }).click();

    // Verify error message
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(
      page.getByText(/already exists|already registered/i),
    ).toBeVisible();
  });

  test("should validate email format", async ({ page }) => {
    // Invalid email formats
    const invalidEmails = [
      "notanemail",
      "missing@domain",
      "@nodomain.com",
      "spaces in@email.com",
      "double@@domain.com",
    ];

    for (const email of invalidEmails) {
      await page.getByPlaceholder(/email/i).fill(email);
      await page
        .getByPlaceholder(/^password/i)
        .first()
        .fill("Password123!");
      await page.getByRole("button", { name: /sign up/i }).click();

      // Verify email validation error
      await expect(page.getByPlaceholder(/email/i)).toHaveAttribute(
        "aria-invalid",
        "true",
      );

      // Clear for next iteration
      await page.getByPlaceholder(/email/i).clear();
    }
  });

  test("should validate password requirements", async ({ page }) => {
    const userData = generateTestData.user();

    // Test weak passwords
    const weakPasswords = [
      "short", // Too short
      "alllowercase", // No uppercase
      "ALLUPPERCASE", // No lowercase
      "NoNumbers!", // No numbers
      "N0Symb0ls", // No special characters
      "12345678", // Only numbers
    ];

    for (const password of weakPasswords) {
      await page.getByPlaceholder(/email/i).fill(userData.email);
      await page
        .getByPlaceholder(/^password/i)
        .first()
        .fill(password);
      await page.getByPlaceholder(/confirm password/i).fill(password);
      await page.getByRole("button", { name: /sign up/i }).click();

      // Verify password validation error
      await expect(
        page.getByText(/password must|password should|weak password/i),
      ).toBeVisible();

      // Clear for next iteration
      await page
        .getByPlaceholder(/^password/i)
        .first()
        .clear();
      await page.getByPlaceholder(/confirm password/i).clear();
    }
  });

  test("should show error for password mismatch", async ({ page }) => {
    const userData = generateTestData.user();

    await page.getByPlaceholder(/email/i).fill(userData.email);
    await page
      .getByPlaceholder(/^password/i)
      .first()
      .fill("Password123!");
    await page
      .getByPlaceholder(/confirm password/i)
      .fill("DifferentPassword123!");

    await page.getByRole("button", { name: /sign up/i }).click();

    // Verify password mismatch error
    await expect(
      page.getByText(/passwords do not match|password mismatch/i),
    ).toBeVisible();
  });

  test("should handle terms and conditions acceptance", async ({ page }) => {
    const userData = generateTestData.user();

    // Fill form
    await page.getByPlaceholder(/email/i).fill(userData.email);
    await page
      .getByPlaceholder(/^password/i)
      .first()
      .fill(userData.password);
    await page.getByPlaceholder(/confirm password/i).fill(userData.password);

    // Check if terms checkbox exists
    const termsCheckbox = page.getByRole("checkbox", {
      name: /terms|agreement|policy/i,
    });
    if (await termsCheckbox.isVisible()) {
      // Try to submit without accepting terms
      await page.getByRole("button", { name: /sign up/i }).click();

      // Should show error
      await expect(page.getByText(/accept.*terms|agree.*terms/i)).toBeVisible();

      // Accept terms and try again
      await termsCheckbox.check();
      await page.getByRole("button", { name: /sign up/i }).click();

      // Should proceed with signup
      await expect(page).toHaveURL(/\/(?!auth)|\/onboarding/);
    }
  });

  test("should navigate to login page", async ({ page }) => {
    await page.getByRole("link", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("should handle OAuth signup options", async ({ page }) => {
    // Check for OAuth buttons
    const googleButton = page.getByRole("button", { name: /google/i });
    const githubButton = page.getByRole("button", { name: /github/i });

    if (await googleButton.isVisible()) {
      await expect(googleButton).toBeEnabled();
    }

    if (await githubButton.isVisible()) {
      await expect(githubButton).toBeEnabled();
    }
  });

  test("should show onboarding flow after signup", async ({ page }) => {
    const userData = generateTestData.user();

    // Complete signup
    await page.getByPlaceholder(/email/i).fill(userData.email);
    await page
      .getByPlaceholder(/^password/i)
      .first()
      .fill(userData.password);
    await page.getByPlaceholder(/confirm password/i).fill(userData.password);
    await page.getByRole("button", { name: /sign up/i }).click();

    // Check if redirected to onboarding
    if (page.url().includes("onboarding")) {
      // Verify onboarding elements
      await expect(page.getByText(/welcome|get started|setup/i)).toBeVisible();
    }
  });
});

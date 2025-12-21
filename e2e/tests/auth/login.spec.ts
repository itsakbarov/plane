import { test, expect } from "../../fixtures/auth";
import { testUsers } from "../../helpers/test-data";

test.describe("Authentication - Login", () => {
  test.beforeEach(async ({ page }) => {
    // Clear any existing session data
    await page.context().clearCookies();
  });

  test("should display login page with all elements @smoke", async ({
    loginPage,
  }) => {
    await loginPage.goto();

    // Verify all login elements are visible
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.signUpLink).toBeVisible();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
  });

  test("should login successfully with valid credentials @critical", async ({
    loginPage,
    page,
  }) => {
    await loginPage.goto();
    await loginPage.login(testUsers.member.email, testUsers.member.password);

    // Verify successful login by checking URL
    await expect(page).toHaveURL(/\/(?!auth)/);

    // Verify user is logged in by checking for profile elements
    await expect(page.getByRole("button", { name: /profile/i })).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login("invalid@email.com", "wrongpassword");

    // Verify error message is shown
    await expect(loginPage.errorMessage).toBeVisible();
    const errorText = await loginPage.getErrorMessage();
    expect(errorText).toMatch(/invalid|incorrect|wrong/i);
  });

  test("should show error for empty email", async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.passwordInput.fill("somepassword");
    await loginPage.submitButton.click();

    // Verify email validation error
    await expect(loginPage.emailInput).toHaveAttribute("aria-invalid", "true");
  });

  test("should show error for empty password", async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.emailInput.fill("test@example.com");
    await loginPage.submitButton.click();

    // Verify password validation error
    await expect(loginPage.passwordInput).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("should navigate to signup page", async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.signUpLink.click();

    // Verify navigation to signup page
    await expect(page).toHaveURL(/\/auth\/sign-up/);
  });

  test("should navigate to forgot password page", async ({
    loginPage,
    page,
  }) => {
    await loginPage.goto();
    await loginPage.forgotPasswordLink.click();

    // Verify navigation to forgot password page
    await expect(page).toHaveURL(/\/auth\/forgot-password/);
  });

  test("should handle OAuth login buttons", async ({ loginPage }) => {
    await loginPage.goto();

    // Check if OAuth buttons are visible (configuration dependent)
    const googleButton = loginPage.googleLoginButton;
    const githubButton = loginPage.githubLoginButton;

    if (await googleButton.isVisible()) {
      await expect(googleButton).toBeEnabled();
    }

    if (await githubButton.isVisible()) {
      await expect(githubButton).toBeEnabled();
    }
  });

  test("should request magic link for valid email", async ({ loginPage }) => {
    await loginPage.goto();

    // Check if magic link feature is enabled
    if (await loginPage.magicLinkButton.isVisible()) {
      await loginPage.requestMagicLink(testUsers.member.email);

      // Verify success message or navigation
      await expect((page) =>
        page.getByText(/magic link sent|check your email/i),
      ).toBeVisible();
    }
  });

  test("should preserve redirect URL after login", async ({
    loginPage,
    page,
  }) => {
    const targetUrl = "/workspace/settings";

    // Try to access protected route
    await page.goto(targetUrl);

    // Should redirect to login
    await expect(page).toHaveURL(/\/auth\/login/);

    // Login
    await loginPage.login(testUsers.member.email, testUsers.member.password);

    // Should redirect back to original URL
    await expect(page).toHaveURL(targetUrl);
  });

  test("should handle session timeout gracefully", async ({
    loginPage,
    page,
    context,
  }) => {
    // Login successfully
    await loginPage.goto();
    await loginPage.login(testUsers.member.email, testUsers.member.password);

    // Clear session cookies to simulate timeout
    await context.clearCookies();

    // Try to navigate to protected page
    await page.goto("/projects");

    // Should redirect to login
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("should handle concurrent login attempts", async ({
    loginPage,
    context,
  }) => {
    // Open multiple tabs
    const page1 = await context.newPage();
    const page2 = await context.newPage();

    const loginPage1 = new LoginPage(page1);
    const loginPage2 = new LoginPage(page2);

    // Login in both tabs simultaneously
    await Promise.all([loginPage1.goto(), loginPage2.goto()]);

    await Promise.all([
      loginPage1.login(testUsers.member.email, testUsers.member.password),
      loginPage2.login(testUsers.member.email, testUsers.member.password),
    ]);

    // Both should be logged in
    await expect(page1).toHaveURL(/\/(?!auth)/);
    await expect(page2).toHaveURL(/\/(?!auth)/);

    await page1.close();
    await page2.close();
  });
});

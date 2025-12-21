import { test, expect } from "../../fixtures/auth";
import { testUsers } from "../../helpers/test-data";

test.describe("Authentication - Logout", () => {
  test.beforeEach(async ({ loginPage }) => {
    // Login before each test
    await loginPage.goto();
    await loginPage.login(testUsers.member.email, testUsers.member.password);
  });

  test("should logout successfully @critical", async ({ homePage, page }) => {
    // Verify logged in
    await expect(homePage.profileDropdown).toBeVisible();

    // Logout
    await homePage.logout();

    // Verify redirected to login page
    await expect(page).toHaveURL(/\/auth\/login/);

    // Verify logged out by trying to access protected route
    await page.goto("/");
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("should clear all session data on logout", async ({
    homePage,
    page,
    context,
  }) => {
    // Get cookies before logout
    const cookiesBefore = await context.cookies();
    const sessionCookies = cookiesBefore.filter(
      (c) =>
        c.name.includes("session") ||
        c.name.includes("token") ||
        c.name.includes("auth"),
    );
    expect(sessionCookies.length).toBeGreaterThan(0);

    // Logout
    await homePage.logout();

    // Check cookies after logout
    const cookiesAfter = await context.cookies();
    const sessionCookiesAfter = cookiesAfter.filter(
      (c) =>
        c.name.includes("session") ||
        c.name.includes("token") ||
        c.name.includes("auth"),
    );
    expect(sessionCookiesAfter.length).toBe(0);
  });

  test("should handle logout from multiple tabs", async ({
    homePage,
    context,
  }) => {
    // Open second tab
    const page2 = await context.newPage();
    await page2.goto("/");

    // Verify both tabs are logged in
    await expect(homePage.profileDropdown).toBeVisible();
    await expect(page2.getByRole("button", { name: /profile/i })).toBeVisible();

    // Logout from first tab
    await homePage.logout();

    // Reload second tab
    await page2.reload();

    // Second tab should be redirected to login
    await expect(page2).toHaveURL(/\/auth\/login/);

    await page2.close();
  });

  test("should prevent access to protected routes after logout", async ({
    homePage,
    page,
  }) => {
    // Logout
    await homePage.logout();

    // Try to access various protected routes
    const protectedRoutes = [
      "/",
      "/projects",
      "/workspace/settings",
      "/profile",
      "/notifications",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/auth\/login/);
    }
  });

  test("should handle logout errors gracefully", async ({
    homePage,
    page,
    context,
  }) => {
    // Intercept logout request to simulate error
    await context.route("**/auth/logout", (route) =>
      route.fulfill({ status: 500, body: "Internal Server Error" }),
    );

    // Attempt logout
    await homePage.logout();

    // Should still redirect to login despite error
    await page.waitForTimeout(2000); // Wait for any error handling

    // Try to access protected route to verify logout
    await page.goto("/");
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("should not auto-login after logout", async ({ homePage, page }) => {
    // Logout
    await homePage.logout();

    // Wait a moment
    await page.waitForTimeout(1000);

    // Navigate to home
    await page.goto("/");

    // Should remain on login page
    await expect(page).toHaveURL(/\/auth\/login/);

    // Should not see any logged-in UI elements
    await expect(
      page.getByRole("button", { name: /profile/i }),
    ).not.toBeVisible();
  });

  test("should clear local storage on logout", async ({ homePage, page }) => {
    // Set some data in local storage
    await page.evaluate(() => {
      localStorage.setItem("user_preferences", "test_data");
      localStorage.setItem("workspace_id", "test_workspace");
    });

    // Verify data exists
    const dataBefore = await page.evaluate(() => ({
      preferences: localStorage.getItem("user_preferences"),
      workspace: localStorage.getItem("workspace_id"),
    }));
    expect(dataBefore.preferences).toBe("test_data");
    expect(dataBefore.workspace).toBe("test_workspace");

    // Logout
    await homePage.logout();

    // Check local storage is cleared
    const dataAfter = await page.evaluate(() => ({
      preferences: localStorage.getItem("user_preferences"),
      workspace: localStorage.getItem("workspace_id"),
    }));
    expect(dataAfter.preferences).toBeNull();
    expect(dataAfter.workspace).toBeNull();
  });
});

import { test as base } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage";
import { HomePage } from "../pages/HomePage";

type AuthFixtures = {
  loginPage: LoginPage;
  homePage: HomePage;
  authenticatedPage: HomePage;
};

export const test = base.extend<AuthFixtures>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await use(loginPage);
  },

  homePage: async ({ page }, use) => {
    const homePage = new HomePage(page);
    await use(homePage);
  },

  authenticatedPage: async ({ page }, use) => {
    // Use saved auth state if available
    const authFile = "auth.json";
    try {
      await page.context().storageState({ path: authFile });
    } catch {
      // If auth state doesn't exist, perform login
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(
        process.env.TEST_USER_EMAIL!,
        process.env.TEST_USER_PASSWORD!,
      );
    }

    const homePage = new HomePage(page);
    await use(homePage);
  },
});

export { expect } from "@playwright/test";

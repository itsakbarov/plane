import { chromium, FullConfig } from "@playwright/test";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.e2e" });

async function globalSetup(config: FullConfig) {
  console.log("Running global setup...");

  // You can perform global setup tasks here, such as:
  // 1. Setting up test database
  // 2. Seeding initial data
  // 3. Starting services
  // 4. Creating test users

  // Store any global data that tests might need
  process.env.GLOBAL_SETUP_COMPLETE = "true";

  // Example: Login and save authentication state for reuse
  if (process.env.TEST_USER_EMAIL && process.env.TEST_USER_PASSWORD) {
    const browser = await chromium.launch();
    const page = await browser.newPage();

    try {
      // Navigate to login page and authenticate
      await page.goto(`${process.env.WEB_URL}/auth/login`);
      // Add actual login steps here based on your app's login flow

      // Save storage state
      await page.context().storageState({ path: "auth.json" });
    } catch (error) {
      console.error("Failed to setup auth state:", error);
    } finally {
      await browser.close();
    }
  }

  console.log("Global setup complete");
}

export default globalSetup;

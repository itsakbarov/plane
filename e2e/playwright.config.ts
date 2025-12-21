import { defineConfig, devices } from "@playwright/test";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config({ path: ".env.e2e" });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : 4,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ["html"],
    ["json", { outputFile: "test-results.json" }],
    ["junit", { outputFile: "junit.xml" }],
    ["list"],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: process.env.BASE_URL || "http://localhost:3000",

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",

    /* Screenshot on failure */
    screenshot: "only-on-failure",

    /* Video on failure */
    video: "retain-on-failure",

    /* Maximum time each action can take */
    actionTimeout: 10000,

    /* Navigation timeout */
    navigationTimeout: 30000,
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: "setup",
      testMatch: /global-setup\.ts/,
    },

    {
      name: "web",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: process.env.WEB_URL || "http://localhost:3000",
      },
      dependencies: ["setup"],
    },

    {
      name: "web-firefox",
      use: {
        ...devices["Desktop Firefox"],
        baseURL: process.env.WEB_URL || "http://localhost:3000",
      },
      dependencies: ["setup"],
    },

    {
      name: "web-safari",
      use: {
        ...devices["Desktop Safari"],
        baseURL: process.env.WEB_URL || "http://localhost:3000",
      },
      dependencies: ["setup"],
    },

    {
      name: "admin",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: process.env.ADMIN_URL || "http://localhost:3001",
      },
      dependencies: ["setup"],
    },

    {
      name: "space",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: process.env.SPACE_URL || "http://localhost:4000",
      },
    },

    {
      name: "api",
      use: {
        baseURL: process.env.API_URL || "http://localhost:8000",
      },
    },

    /* Test against mobile viewports. */
    {
      name: "mobile-chrome",
      use: {
        ...devices["Pixel 5"],
        baseURL: process.env.WEB_URL || "http://localhost:3000",
      },
      dependencies: ["setup"],
    },

    {
      name: "mobile-safari",
      use: {
        ...devices["iPhone 12"],
        baseURL: process.env.WEB_URL || "http://localhost:3000",
      },
      dependencies: ["setup"],
    },
  ],

  /* Maximum time one test can run for. */
  timeout: 60000,

  expect: {
    /**
     * Maximum time expect() should wait for the condition to be met.
     * For example in `await expect(locator).toHaveText();`
     */
    timeout: 10000,
  },

  /* Run your local dev server before starting the tests */
  webServer: process.env.CI
    ? undefined
    : [
        {
          command: "cd ../apps/api && python manage.py runserver",
          port: 8000,
          reuseExistingServer: true,
          timeout: 120000,
        },
        {
          command: "cd .. && pnpm dev",
          port: 3000,
          reuseExistingServer: true,
          timeout: 120000,
        },
      ],
});

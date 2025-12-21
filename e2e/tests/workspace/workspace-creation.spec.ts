import { test, expect } from "../../fixtures/auth";
import { WorkspacePage } from "../../pages/WorkspacePage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Workspace - Creation", () => {
  let workspacePage: WorkspacePage;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    workspacePage = new WorkspacePage(page);
    await workspacePage.goto();
  });

  test("should create a new workspace @critical", async ({ page }) => {
    const workspaceData = generateTestData.workspace();

    // Create workspace
    await workspacePage.createWorkspace(
      workspaceData.name,
      workspaceData.slug,
      workspaceData.description,
    );

    // Verify workspace was created
    await expect(page).toHaveURL(new RegExp(`/${workspaceData.slug}/`));
    await expect(workspacePage.workspaceDropdown).toContainText(
      workspaceData.name,
    );
  });

  test("should validate workspace name", async ({ page }) => {
    await workspacePage.createWorkspaceButton.click();

    // Try empty name
    await workspacePage.createButton.click();
    await expect(workspacePage.workspaceNameInput).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // Try very long name
    const longName = "a".repeat(256);
    await workspacePage.workspaceNameInput.fill(longName);
    await workspacePage.createButton.click();
    await expect(page.getByText(/too long|maximum/i)).toBeVisible();
  });

  test("should auto-generate workspace slug", async ({ page }) => {
    await workspacePage.createWorkspaceButton.click();

    const workspaceName = "My Test Workspace 123";
    await workspacePage.workspaceNameInput.fill(workspaceName);

    // Check slug is auto-generated
    const slugValue = await workspacePage.workspaceSlugInput.inputValue();
    expect(slugValue).toMatch(/my-test-workspace-123/i);
  });

  test("should validate workspace slug", async ({ page }) => {
    await workspacePage.createWorkspaceButton.click();

    const workspaceName = generateTestData.workspace().name;
    await workspacePage.workspaceNameInput.fill(workspaceName);

    // Test invalid slugs
    const invalidSlugs = [
      "spaces in slug",
      "UPPERCASE",
      "special@chars",
      "123-start-with-number",
      "end-with-dash-",
      "--double-dash",
      "a", // Too short
    ];

    for (const slug of invalidSlugs) {
      await workspacePage.workspaceSlugInput.clear();
      await workspacePage.workspaceSlugInput.fill(slug);
      await workspacePage.createButton.click();

      // Should show validation error
      await expect(
        page.getByText(/invalid|format|alphanumeric/i),
      ).toBeVisible();
    }
  });

  test("should handle duplicate workspace slug", async ({ page }) => {
    const workspaceData = generateTestData.workspace();

    // Create first workspace
    await workspacePage.createWorkspace(workspaceData.name, workspaceData.slug);

    // Try to create another with same slug
    await workspacePage.goto();
    await workspacePage.createWorkspaceButton.click();
    await workspacePage.workspaceNameInput.fill("Different Name");
    await workspacePage.workspaceSlugInput.clear();
    await workspacePage.workspaceSlugInput.fill(workspaceData.slug);
    await workspacePage.createButton.click();

    // Should show error
    await expect(
      page.getByText(/already exists|taken|duplicate/i),
    ).toBeVisible();
  });

  test("should upload workspace logo", async ({ page }) => {
    await workspacePage.createWorkspaceButton.click();

    const workspaceData = generateTestData.workspace();
    await workspacePage.workspaceNameInput.fill(workspaceData.name);

    // Upload logo
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: Buffer.from("fake-image-data"),
    });

    // Verify preview is shown
    await expect(
      page.getByRole("img", { name: /preview|logo/i }),
    ).toBeVisible();

    // Create workspace
    await workspacePage.createButton.click();
    await expect(page).toHaveURL(new RegExp(`/${workspaceData.slug}/`));
  });

  test("should cancel workspace creation", async ({ page }) => {
    const currentUrl = page.url();

    await workspacePage.createWorkspaceButton.click();

    // Fill some data
    await workspacePage.workspaceNameInput.fill("Test Workspace");

    // Cancel
    await workspacePage.cancelButton.click();

    // Should close modal and stay on same page
    await expect(workspacePage.workspaceNameInput).not.toBeVisible();
    await expect(page).toHaveURL(currentUrl);
  });

  test("should show workspace creation limits", async ({ page }) => {
    // This test assumes there might be workspace limits
    // Check if there's a limit indicator
    const limitText = page.getByText(/workspace.*limit|maximum.*workspaces/i);
    if (await limitText.isVisible()) {
      const text = await limitText.textContent();
      expect(text).toMatch(/\d+/); // Should contain a number
    }
  });

  test("should create multiple workspaces", async ({ page }) => {
    const workspaces = [];

    // Create 3 workspaces
    for (let i = 0; i < 3; i++) {
      const data = generateTestData.workspace();
      workspaces.push(data);

      await workspacePage.goto();
      await workspacePage.createWorkspace(data.name, data.slug);

      // Verify creation
      await expect(page).toHaveURL(new RegExp(`/${data.slug}/`));
    }

    // Verify all workspaces exist
    const count = await workspacePage.getWorkspaceCount();
    expect(count).toBeGreaterThanOrEqual(3);
  });
});

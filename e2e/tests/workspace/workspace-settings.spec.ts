import { test, expect } from "../../fixtures/auth";
import { WorkspacePage } from "../../pages/WorkspacePage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Workspace - Settings", () => {
  let workspacePage: WorkspacePage;
  let testWorkspace: any;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    workspacePage = new WorkspacePage(page);

    // Create a test workspace
    testWorkspace = generateTestData.workspace();
    await workspacePage.goto();
    await workspacePage.createWorkspace(testWorkspace.name, testWorkspace.slug);

    // Navigate to settings
    await workspacePage.gotoSettings();
  });

  test("should display workspace settings @smoke", async ({ page }) => {
    // Verify all settings tabs are visible
    await expect(workspacePage.generalTab).toBeVisible();
    await expect(workspacePage.membersTab).toBeVisible();
    await expect(workspacePage.billingTab).toBeVisible();
    await expect(workspacePage.integrationsTab).toBeVisible();
    await expect(workspacePage.importExportTab).toBeVisible();
  });

  test("should update workspace name @critical", async ({ page }) => {
    const newName = "Updated Workspace Name";

    await workspacePage.updateWorkspaceSettings({
      name: newName,
    });

    // Verify update
    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();

    // Refresh and verify persistence
    await page.reload();
    const nameInput = page.getByLabel(/workspace.*name/i);
    await expect(nameInput).toHaveValue(newName);
  });

  test("should update workspace slug", async ({ page }) => {
    const newSlug = "updated-slug-123";

    await workspacePage.updateWorkspaceSettings({
      slug: newSlug,
    });

    // Verify URL updated
    await expect(page).toHaveURL(new RegExp(`/${newSlug}/`));
  });

  test("should update workspace description", async ({ page }) => {
    const newDescription =
      "This is an updated workspace description for testing purposes.";

    await workspacePage.updateWorkspaceSettings({
      description: newDescription,
    });

    // Verify update
    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();

    // Refresh and verify persistence
    await page.reload();
    const descInput = page.getByLabel(/description/i);
    await expect(descInput).toHaveValue(newDescription);
  });

  test("should validate workspace settings", async ({ page }) => {
    // Try empty name
    await workspacePage.updateWorkspaceSettings({
      name: "",
    });
    await expect(page.getByText(/required|cannot be empty/i)).toBeVisible();

    // Try invalid slug
    await workspacePage.updateWorkspaceSettings({
      slug: "invalid slug with spaces",
    });
    await expect(page.getByText(/invalid|format/i)).toBeVisible();
  });

  test("should upload workspace logo in settings", async ({ page }) => {
    await workspacePage.generalTab.click();

    const logoButton = page.getByRole("button", {
      name: /upload.*logo|change.*logo/i,
    });
    await logoButton.click();

    // Upload new logo
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "new-logo.png",
      mimeType: "image/png",
      buffer: Buffer.from("fake-image-data"),
    });

    // Save changes
    await page.getByRole("button", { name: /save|update/i }).click();
    await expect(page.getByText(/updated.*successfully/i)).toBeVisible();
  });

  test("should remove workspace logo", async ({ page }) => {
    await workspacePage.generalTab.click();

    // Look for remove logo option
    const removeButton = page.getByRole("button", {
      name: /remove.*logo|delete.*logo/i,
    });
    if (await removeButton.isVisible()) {
      await removeButton.click();

      // Confirm removal
      await page.getByRole("button", { name: /confirm|remove/i }).click();
      await expect(page.getByText(/removed.*successfully/i)).toBeVisible();
    }
  });

  test("should show workspace danger zone", async ({ page }) => {
    await workspacePage.generalTab.click();

    // Scroll to danger zone
    await page.getByText(/danger zone/i).scrollIntoViewIfNeeded();

    // Verify delete option exists
    await expect(
      page.getByRole("button", { name: /delete.*workspace/i }),
    ).toBeVisible();
  });

  test("should delete workspace", async ({ page }) => {
    await workspacePage.deleteWorkspace();

    // Should redirect after deletion
    await expect(page).not.toHaveURL(new RegExp(`/${testWorkspace.slug}/`));

    // Verify workspace is deleted
    const workspaceCount = await workspacePage.getWorkspaceCount();
    const isActive = await workspacePage.isWorkspaceActive(testWorkspace.name);
    expect(isActive).toBe(false);
  });

  test("should export workspace data", async ({ page }) => {
    await workspacePage.importExportTab.click();

    // Start export
    const exportButton = page.getByRole("button", { name: /export/i });
    await exportButton.click();

    // Select export options
    const exportModal = page.getByRole("dialog");
    if (await exportModal.isVisible()) {
      // Select what to export (projects, issues, etc.)
      await page.getByRole("checkbox", { name: /projects/i }).check();
      await page.getByRole("checkbox", { name: /issues/i }).check();

      // Trigger export
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: /download|export/i }).click(),
      ]);

      // Verify download
      expect(download.suggestedFilename()).toMatch(/workspace.*export/i);
    }
  });

  test("should handle workspace transfer ownership", async ({ page }) => {
    await workspacePage.generalTab.click();

    const transferButton = page.getByRole("button", {
      name: /transfer.*ownership/i,
    });
    if (await transferButton.isVisible()) {
      await transferButton.click();

      // Verify transfer modal
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByText(/transfer.*ownership/i)).toBeVisible();

      // Cancel for safety
      await page.getByRole("button", { name: /cancel/i }).click();
    }
  });
});

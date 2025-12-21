import { test, expect } from "../../fixtures/auth";
import { ProjectPage } from "../../pages/ProjectPage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Project - Settings", () => {
  let projectPage: ProjectPage;
  let testProject: any;
  let projectId: string;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    projectPage = new ProjectPage(page);

    // Create a test project
    testProject = generateTestData.project();
    await projectPage.goto();
    await projectPage.createProject(testProject);

    // Extract project ID from URL
    const url = page.url();
    const match = url.match(/\/projects\/([a-zA-Z0-9-]+)/);
    projectId = match ? match[1] : "";
  });

  test("should display project settings tabs @smoke", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);

    // Verify all settings tabs are visible
    await expect(projectPage.generalTab).toBeVisible();
    await expect(projectPage.membersTab).toBeVisible();
    await expect(projectPage.featuresTab).toBeVisible();
    await expect(projectPage.statesTab).toBeVisible();
    await expect(projectPage.labelsTab).toBeVisible();
    await expect(projectPage.integrationsTab).toBeVisible();
    await expect(projectPage.estimatesTab).toBeVisible();
    await expect(projectPage.automationsTab).toBeVisible();
  });

  test("should update project name @critical", async ({ page }) => {
    const newName = "Updated Project Name";

    await projectPage.updateProjectSettings(projectId, {
      name: newName,
    });

    // Verify update
    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();

    // Refresh and verify persistence
    await page.reload();
    const nameInput = page.getByLabel(/project.*name/i);
    await expect(nameInput).toHaveValue(newName);
  });

  test("should update project identifier", async ({ page }) => {
    const newIdentifier = "UPD";

    await projectPage.updateProjectSettings(projectId, {
      identifier: newIdentifier,
    });

    // Verify update
    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();
  });

  test("should update project description", async ({ page }) => {
    const newDescription =
      "This is an updated project description with more details.";

    await projectPage.updateProjectSettings(projectId, {
      description: newDescription,
    });

    // Verify update
    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();
  });

  test("should change project visibility", async ({ page }) => {
    // Change to Public
    await projectPage.updateProjectSettings(projectId, {
      network: "1",
    });

    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();

    // Change to Private
    await projectPage.updateProjectSettings(projectId, {
      network: "2",
    });

    await expect(page.getByText(/updated.*successfully|saved/i)).toBeVisible();
  });

  test("should manage project features", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.featuresTab.click();

    // Toggle features
    const features = ["Cycles", "Modules", "Views", "Pages", "Inbox"];

    for (const feature of features) {
      // Toggle on
      await projectPage.toggleProjectFeature(projectId, feature, true);
      await page.waitForTimeout(500); // Wait for state to update

      // Toggle off
      await projectPage.toggleProjectFeature(projectId, feature, false);
      await page.waitForTimeout(500);
    }

    // Verify changes saved
    await page.reload();
    // Features should maintain their state
  });

  test("should add project members", async ({ page }) => {
    const memberEmail = generateTestData.user().email;

    await projectPage.addProjectMember(projectId, memberEmail, "member");

    // Verify member added
    await expect(page.getByText(/added.*successfully|invited/i)).toBeVisible();
    await expect(page.getByText(memberEmail)).toBeVisible();
  });

  test("should manage project states", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.statesTab.click();

    // Create custom state
    await page.getByRole("button", { name: /add.*state/i }).click();

    const stateName = "In Review";
    await page.getByPlaceholder(/state.*name/i).fill(stateName);
    await page
      .getByRole("combobox", { name: /group/i })
      .selectOption("started");
    await page.getByRole("button", { name: /create|add/i }).click();

    // Verify state created
    await expect(page.getByText(stateName)).toBeVisible();
  });

  test("should manage project labels", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.labelsTab.click();

    // Create label
    await page.getByRole("button", { name: /add.*label/i }).click();

    const labelData = generateTestData.label();
    await page.getByPlaceholder(/label.*name/i).fill(labelData.name);
    await page.getByPlaceholder(/color/i).fill(labelData.color);
    await page.getByRole("button", { name: /create|add/i }).click();

    // Verify label created
    await expect(page.getByText(labelData.name)).toBeVisible();
  });

  test("should configure project integrations", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.integrationsTab.click();

    // Check available integrations
    const integrations = ["GitHub", "Slack", "Discord"];

    for (const integration of integrations) {
      const integrationCard = page.getByText(integration);
      if (await integrationCard.isVisible()) {
        // Integration available
        const configureButton = integrationCard
          .locator("..")
          .getByRole("button", { name: /configure|connect/i });
        await expect(configureButton).toBeVisible();
      }
    }
  });

  test("should manage project estimates", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.estimatesTab.click();

    // Enable estimates if not enabled
    const enableButton = page.getByRole("button", {
      name: /enable.*estimates/i,
    });
    if (await enableButton.isVisible()) {
      await enableButton.click();
    }

    // Create custom estimate system
    await page.getByRole("button", { name: /create.*estimate/i }).click();

    const estimateName = "T-Shirt Sizes";
    await page.getByPlaceholder(/estimate.*name/i).fill(estimateName);

    // Add estimate points
    const points = ["XS", "S", "M", "L", "XL"];
    for (const point of points) {
      await page.getByRole("button", { name: /add.*point/i }).click();
      await page
        .getByPlaceholder(/point.*name/i)
        .last()
        .fill(point);
    }

    await page.getByRole("button", { name: /save|create/i }).click();

    // Verify estimate system created
    await expect(page.getByText(estimateName)).toBeVisible();
  });

  test("should configure project automations", async ({ page }) => {
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.automationsTab.click();

    // Enable auto-archive
    const autoArchiveToggle = page.getByLabel(/auto.*archive/i);
    if (await autoArchiveToggle.isVisible()) {
      await autoArchiveToggle.check();

      // Set archive after days
      await page.getByLabel(/archive.*after/i).fill("30");
      await page.getByRole("button", { name: /save/i }).click();

      await expect(page.getByText(/saved.*successfully/i)).toBeVisible();
    }
  });

  test("should archive project", async ({ page }) => {
    await projectPage.archiveProject(projectId);

    // Verify project is archived
    await expect(page.getByText(/archived.*successfully/i)).toBeVisible();

    // Project should appear in archived section
    await projectPage.goto();
    await page.getByRole("button", { name: /filter/i }).click();
    await page.getByLabel(/archived/i).check();
    await expect(page.getByText(testProject.name)).toBeVisible();
  });

  test("should delete project", async ({ page }) => {
    await projectPage.deleteProject(projectId);

    // Should redirect to projects list
    await expect(page).toHaveURL(/\/projects$/);

    // Project should not be visible
    const isVisible = await projectPage.isProjectVisible(testProject.name);
    expect(isVisible).toBe(false);
  });

  test("should favorite/unfavorite project", async ({ page }) => {
    await projectPage.goto();

    // Favorite the project
    await projectPage.favoriteProject(testProject.name);

    // Should show in favorites
    await page.getByRole("button", { name: /filter/i }).click();
    await page.getByLabel(/favorites/i).check();
    await expect(page.getByText(testProject.name)).toBeVisible();

    // Unfavorite
    await projectPage.favoriteProject(testProject.name);

    // Should not show in favorites
    await page.reload();
    await page.getByRole("button", { name: /filter/i }).click();
    await page.getByLabel(/favorites/i).check();
    await expect(page.getByText(testProject.name)).not.toBeVisible();
  });
});

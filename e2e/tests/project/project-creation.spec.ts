import { test, expect } from "../../fixtures/auth";
import { ProjectPage } from "../../pages/ProjectPage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Project - Creation", () => {
  let projectPage: ProjectPage;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    projectPage = new ProjectPage(page);
    await projectPage.goto();
  });

  test("should create a new project @critical", async ({ page }) => {
    const projectData = generateTestData.project();

    await projectPage.createProject({
      name: projectData.name,
      identifier: projectData.identifier,
      description: projectData.description,
      network: projectData.network as "0" | "1" | "2",
    });

    // Verify project was created
    await expect(page).toHaveURL(/\/projects\/[a-zA-Z0-9-]+/);
    await expect(page.getByText(projectData.name)).toBeVisible();
  });

  test("should validate project name @smoke", async ({ page }) => {
    await projectPage.createProjectButton.click();

    // Try empty name
    await projectPage.createButton.click();
    await expect(projectPage.projectNameInput).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // Try very long name
    const longName = "a".repeat(256);
    await projectPage.projectNameInput.fill(longName);
    await projectPage.createButton.click();
    await expect(page.getByText(/too long|maximum/i)).toBeVisible();
  });

  test("should auto-generate project identifier", async ({ page }) => {
    await projectPage.createProjectButton.click();

    const projectName = "My Amazing Project 2024";
    await projectPage.projectNameInput.fill(projectName);

    // Check identifier is auto-generated
    const identifierValue =
      await projectPage.projectIdentifierInput.inputValue();
    expect(identifierValue).toMatch(/MAP/); // Should take initials
  });

  test("should validate project identifier", async ({ page }) => {
    await projectPage.createProjectButton.click();

    const projectName = generateTestData.project().name;
    await projectPage.projectNameInput.fill(projectName);

    // Test invalid identifiers
    const invalidIdentifiers = [
      "ab", // Too short
      "ABCDEF", // Too long
      "123", // Numbers only
      "A-B", // Special chars
      "abc", // Lowercase
    ];

    for (const identifier of invalidIdentifiers) {
      await projectPage.projectIdentifierInput.clear();
      await projectPage.projectIdentifierInput.fill(identifier);
      await projectPage.createButton.click();

      // Should show validation error
      await expect(
        page.getByText(/3-5.*uppercase|invalid.*identifier/i),
      ).toBeVisible();
    }
  });

  test("should handle duplicate project names", async ({ page }) => {
    const projectData = generateTestData.project();

    // Create first project
    await projectPage.createProject(projectData);

    // Try to create another with same name
    await projectPage.goto();
    await projectPage.createProjectButton.click();
    await projectPage.projectNameInput.fill(projectData.name);
    await projectPage.createButton.click();

    // Should either show error or create with different identifier
    const currentUrl = page.url();
    if (!currentUrl.includes("/projects/")) {
      await expect(page.getByText(/already exists|duplicate/i)).toBeVisible();
    }
  });

  test("should set project visibility", async ({ page }) => {
    const projectData = generateTestData.project();

    // Test each visibility option
    const visibilities = [
      { value: "0", name: "Secret" },
      { value: "1", name: "Public" },
      { value: "2", name: "Private" },
    ] as const;

    for (const visibility of visibilities) {
      await projectPage.goto();
      await projectPage.createProject({
        name: `${projectData.name} ${visibility.name}`,
        identifier: `${projectData.identifier}${visibility.value}`,
        network: visibility.value as "0" | "1" | "2",
      });

      // Verify project created with correct visibility
      await expect(
        page.getByText(new RegExp(visibility.name, "i")),
      ).toBeVisible();
    }
  });

  test("should assign project lead", async ({ page }) => {
    await projectPage.createProjectButton.click();

    const projectData = generateTestData.project();
    await projectPage.projectNameInput.fill(projectData.name);

    // Check if lead selector has options
    await projectPage.projectLeadSelect.click();
    const options = await page.getByRole("option").count();

    if (options > 0) {
      // Select first available lead
      await page.getByRole("option").first().click();
      await projectPage.createButton.click();

      // Verify project created
      await expect(page).toHaveURL(/\/projects\/[a-zA-Z0-9-]+/);
    } else {
      // No leads available, create without
      await page.keyboard.press("Escape");
      await projectPage.createButton.click();
    }
  });

  test("should upload project cover image", async ({ page }) => {
    await projectPage.createProjectButton.click();

    const projectData = generateTestData.project();
    await projectPage.projectNameInput.fill(projectData.name);

    // Upload cover image
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from("fake-image-data"),
    });

    // Verify preview is shown
    await expect(
      page.getByRole("img", { name: /preview|cover/i }),
    ).toBeVisible();

    // Create project
    await projectPage.createButton.click();
    await expect(page).toHaveURL(/\/projects\/[a-zA-Z0-9-]+/);
  });

  test("should cancel project creation", async ({ page }) => {
    const currentUrl = page.url();

    await projectPage.createProjectButton.click();

    // Fill some data
    await projectPage.projectNameInput.fill("Test Project");

    // Cancel
    await projectPage.cancelButton.click();

    // Should close modal and stay on same page
    await expect(projectPage.projectNameInput).not.toBeVisible();
    await expect(page).toHaveURL(currentUrl);
  });

  test("should create project with emoji in name", async ({ page }) => {
    const projectData = {
      name: "🚀 Rocket Project",
      identifier: "ROCK",
    };

    await projectPage.createProject(projectData);

    // Verify project created with emoji
    await expect(page.getByText(projectData.name)).toBeVisible();
  });

  test("should show recently created projects", async ({ page }) => {
    const projects = [];

    // Create multiple projects
    for (let i = 0; i < 3; i++) {
      const data = generateTestData.project();
      projects.push(data);

      await projectPage.goto();
      await projectPage.createProject(data);

      // Go back to projects list
      await projectPage.goto();
    }

    // Verify all projects are visible
    for (const project of projects) {
      await expect(page.getByText(project.name)).toBeVisible();
    }
  });
});

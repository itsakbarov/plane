import { test, expect } from "../../fixtures/auth";
import { ProjectPage } from "../../pages/ProjectPage";
import { IssuePage } from "../../pages/IssuePage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Issue - Creation", () => {
  let projectPage: ProjectPage;
  let issuePage: IssuePage;
  let testProject: any;
  let projectId: string;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    projectPage = new ProjectPage(page);
    issuePage = new IssuePage(page);

    // Create a test project
    testProject = generateTestData.project();
    await projectPage.goto();
    await projectPage.createProject(testProject);

    // Extract project ID from URL
    const url = page.url();
    const match = url.match(/\/projects\/([a-zA-Z0-9-]+)/);
    projectId = match ? match[1] : "";

    // Navigate to issues
    await issuePage.goto(projectId);
  });

  test("should create a basic issue @critical", async ({ page }) => {
    const issueData = generateTestData.issue();

    await issuePage.createIssue({
      title: issueData.name,
      description: issueData.description,
    });

    // Verify issue was created
    await expect(page.getByText(issueData.name)).toBeVisible();

    // Verify in issues list
    await expect(await issuePage.getIssueCount()).toBeGreaterThan(0);
  });

  test("should create issue with all fields @smoke", async ({ page }) => {
    const issueData = generateTestData.issue();

    await issuePage.createIssue({
      title: issueData.name,
      description: issueData.description,
      priority: issueData.priority,
      state: "backlog",
      estimate: issueData.estimate_point?.toString(),
      dueDate: new Date(issueData.target_date),
    });

    // Verify all fields were set
    await page.getByText(issueData.name).click();

    await expect(page.getByText(issueData.description)).toBeVisible();
    await expect(
      page.getByText(new RegExp(issueData.priority, "i")),
    ).toBeVisible();
    await expect(page.getByText(/backlog/i)).toBeVisible();
  });

  test("should validate required fields", async ({ page }) => {
    await issuePage.createIssueButton.click();

    // Try to create without title
    await issuePage.createButton.click();

    // Should show validation error
    await expect(issuePage.issueTitleInput).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("should create sub-issue", async ({ page }) => {
    // First create parent issue
    const parentIssue = generateTestData.issue();
    await issuePage.createIssue({
      title: parentIssue.name,
    });

    // Create sub-issue
    const subIssue = generateTestData.issue();
    await issuePage.createIssue({
      title: subIssue.name,
      parentIssue: parentIssue.name,
    });

    // Verify parent-child relationship
    await expect(page.getByText(subIssue.name)).toBeVisible();
    await expect(page.getByText(/sub-issue/i)).toBeVisible();
  });

  test("should create issue with multiple assignees", async ({ page }) => {
    const issueData = generateTestData.issue();

    // Get available assignees
    await issuePage.createIssueButton.click();
    await issuePage.assigneeSelector.click();

    const assigneeOptions = await page.getByRole("option").all();
    const assigneeNames = [];

    if (assigneeOptions.length > 0) {
      // Select first two assignees
      for (let i = 0; i < Math.min(2, assigneeOptions.length); i++) {
        const name = await assigneeOptions[i].textContent();
        if (name) assigneeNames.push(name);
        await assigneeOptions[i].click();
      }

      await page.keyboard.press("Escape");
      await issuePage.issueTitleInput.fill(issueData.name);
      await issuePage.createButton.click();

      // Verify assignees are shown
      await page.getByText(issueData.name).click();
      for (const assignee of assigneeNames) {
        await expect(page.getByText(assignee)).toBeVisible();
      }
    }
  });

  test("should create issue with labels", async ({ page }) => {
    // First create some labels
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.labelsTab.click();

    const labels = [];
    for (let i = 0; i < 3; i++) {
      const label = generateTestData.label();
      labels.push(label);

      await page.getByRole("button", { name: /add.*label/i }).click();
      await page.getByPlaceholder(/label.*name/i).fill(label.name);
      await page.getByRole("button", { name: /create|add/i }).click();
    }

    // Navigate back to issues
    await issuePage.goto(projectId);

    // Create issue with labels
    const issueData = generateTestData.issue();
    await issuePage.createIssueButton.click();
    await issuePage.issueTitleInput.fill(issueData.name);

    // Add labels
    await issuePage.labelSelector.click();
    for (const label of labels.slice(0, 2)) {
      await page.getByRole("option", { name: label.name }).click();
    }
    await page.keyboard.press("Escape");

    await issuePage.createButton.click();

    // Verify labels are applied
    await page.getByText(issueData.name).click();
    for (const label of labels.slice(0, 2)) {
      await expect(page.getByText(label.name)).toBeVisible();
    }
  });

  test("should create issue with custom state", async ({ page }) => {
    // First create a custom state
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.statesTab.click();

    const customState = "In QA";
    await page.getByRole("button", { name: /add.*state/i }).click();
    await page.getByPlaceholder(/state.*name/i).fill(customState);
    await page.getByRole("button", { name: /create|add/i }).click();

    // Navigate back to issues
    await issuePage.goto(projectId);

    // Create issue with custom state
    const issueData = generateTestData.issue();
    await issuePage.createIssue({
      title: issueData.name,
      state: customState,
    });

    // Verify custom state is applied
    await page.getByText(issueData.name).click();
    await expect(page.getByText(customState)).toBeVisible();
  });

  test("should handle issue creation errors", async ({ page, context }) => {
    // Intercept API to simulate error
    await context.route("**/api/issues", (route) =>
      route.fulfill({ status: 500, body: "Server error" }),
    );

    const issueData = generateTestData.issue();
    await issuePage.createIssue({
      title: issueData.name,
    });

    // Should show error message
    await expect(page.getByText(/error|failed/i)).toBeVisible();
  });

  test("should save draft issue", async ({ page }) => {
    const issueData = generateTestData.issue();

    await issuePage.createIssueButton.click();
    await issuePage.issueTitleInput.fill(issueData.name);
    await issuePage.issueDescriptionEditor.fill(issueData.description);

    // Look for draft save indicator
    const draftIndicator = page.getByText(/draft|saving/i);
    if (await draftIndicator.isVisible()) {
      await expect(draftIndicator).toContainText(/saved/i);
    }

    // Cancel and check if draft is preserved
    await issuePage.cancelButton.click();
    await issuePage.createIssueButton.click();

    // Check if draft data is restored
    const titleValue = await issuePage.issueTitleInput.inputValue();
    if (titleValue) {
      expect(titleValue).toBe(issueData.name);
    }
  });

  test("should create issue using quick add", async ({ page }) => {
    // Look for quick add option
    const quickAddButton = page.getByRole("button", {
      name: /quick.*add|^c$/i,
    });

    if (await quickAddButton.isVisible()) {
      await quickAddButton.click();

      const issueData = generateTestData.issue();
      await page.getByPlaceholder(/type.*issue/i).fill(issueData.name);
      await page.keyboard.press("Enter");

      // Verify issue created
      await expect(page.getByText(issueData.name)).toBeVisible();
    }
  });

  test("should create issue from template", async ({ page }) => {
    // Check if templates are available
    await issuePage.createIssueButton.click();

    const templateButton = page.getByRole("button", { name: /template/i });
    if (await templateButton.isVisible()) {
      await templateButton.click();

      // Select a template if available
      const templates = await page.getByRole("option").all();
      if (templates.length > 0) {
        await templates[0].click();

        // Verify template content is loaded
        const titleValue = await issuePage.issueTitleInput.inputValue();
        expect(titleValue).not.toBe("");
      }
    }
  });

  test("should create recurring issue", async ({ page }) => {
    const issueData = generateTestData.issue();

    await issuePage.createIssueButton.click();
    await issuePage.issueTitleInput.fill(issueData.name);

    // Look for recurring option
    const recurringCheckbox = page.getByRole("checkbox", {
      name: /recurring/i,
    });
    if (await recurringCheckbox.isVisible()) {
      await recurringCheckbox.check();

      // Set recurrence pattern
      await page
        .getByRole("combobox", { name: /frequency/i })
        .selectOption("weekly");

      await issuePage.createButton.click();

      // Verify recurring indicator
      await expect(page.getByText(/recurring/i)).toBeVisible();
    }
  });
});

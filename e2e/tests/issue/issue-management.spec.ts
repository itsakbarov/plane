import { test, expect } from "../../fixtures/auth";
import { ProjectPage } from "../../pages/ProjectPage";
import { IssuePage } from "../../pages/IssuePage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Issue - Management", () => {
  let projectPage: ProjectPage;
  let issuePage: IssuePage;
  let testProject: any;
  let projectId: string;
  let testIssue: any;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    projectPage = new ProjectPage(page);
    issuePage = new IssuePage(page);

    // Create test project and issue
    testProject = generateTestData.project();
    await projectPage.goto();
    await projectPage.createProject(testProject);

    // Extract project ID
    const url = page.url();
    const match = url.match(/\/projects\/([a-zA-Z0-9-]+)/);
    projectId = match ? match[1] : "";

    // Create test issue
    await issuePage.goto(projectId);
    testIssue = generateTestData.issue();
    await issuePage.createIssue({
      title: testIssue.name,
      description: testIssue.description,
    });
  });

  test("should update issue title @critical", async ({ page }) => {
    const newTitle = "Updated Issue Title";

    await page.getByText(testIssue.name).click();
    await issuePage.editButton.click();

    await issuePage.issueTitleInput.clear();
    await issuePage.issueTitleInput.fill(newTitle);
    await issuePage.updateButton.click();

    // Verify update
    await expect(page.getByText(newTitle)).toBeVisible();
  });

  test("should update issue description", async ({ page }) => {
    const newDescription = "Updated description with more details";

    await page.getByText(testIssue.name).click();
    await issuePage.editButton.click();

    await issuePage.issueDescriptionEditor.clear();
    await issuePage.issueDescriptionEditor.fill(newDescription);
    await issuePage.updateButton.click();

    // Verify update
    await expect(page.getByText(newDescription)).toBeVisible();
  });

  test("should change issue priority @smoke", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Change priority using inline edit
    const priorityButton = page.getByRole("button", { name: /priority/i });
    await priorityButton.click();
    await page.getByRole("option", { name: /urgent/i }).click();

    // Verify change
    await expect(page.getByText(/urgent/i)).toBeVisible();
  });

  test("should change issue state", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Change state
    const stateButton = page.getByRole("button", { name: /state|status/i });
    await stateButton.click();
    await page.getByRole("option", { name: /started/i }).click();

    // Verify change
    await expect(page.getByText(/started/i)).toBeVisible();
  });

  test("should assign issue to user", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Assign user
    const assignButton = page.getByRole("button", { name: /assign/i });
    await assignButton.click();

    const assignees = await page.getByRole("option").all();
    if (assignees.length > 0) {
      const assigneeName = await assignees[0].textContent();
      await assignees[0].click();

      // Verify assignment
      if (assigneeName) {
        await expect(page.getByText(assigneeName)).toBeVisible();
      }
    }
  });

  test("should add labels to issue", async ({ page }) => {
    // Create labels first
    const label = generateTestData.label();
    await projectPage.gotoProjectSettings(projectId);
    await projectPage.labelsTab.click();

    await page.getByRole("button", { name: /add.*label/i }).click();
    await page.getByPlaceholder(/label.*name/i).fill(label.name);
    await page.getByRole("button", { name: /create|add/i }).click();

    // Navigate to issue
    await issuePage.goto(projectId);
    await page.getByText(testIssue.name).click();

    // Add label
    const labelButton = page.getByRole("button", { name: /label/i });
    await labelButton.click();
    await page.getByRole("option", { name: label.name }).click();

    // Verify label added
    await expect(page.getByText(label.name)).toBeVisible();
  });

  test("should set due date", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Set due date
    const dueDateButton = page.getByRole("button", { name: /due.*date/i });
    await dueDateButton.click();

    // Select tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.getDate().toString();

    await page.getByRole("button", { name: dateStr }).click();

    // Verify due date set
    await expect(page.getByText(/due.*tomorrow/i)).toBeVisible();
  });

  test("should add comment to issue @critical", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    const comment = "This is a test comment with some details";
    await issuePage.addComment(comment);

    // Verify comment added
    await issuePage.commentsTab.click();
    await expect(page.getByText(comment)).toBeVisible();
  });

  test("should mention user in comment", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Type comment with mention
    await issuePage.commentInput.fill("@");

    // Wait for mention dropdown
    await page.waitForTimeout(500);
    const mentions = await page.getByRole("option").all();

    if (mentions.length > 0) {
      const userName = await mentions[0].textContent();
      await mentions[0].click();

      await issuePage.commentInput.fill(" needs to review this");
      await issuePage.commentButton.click();

      // Verify mention
      if (userName) {
        await expect(page.getByText(`@${userName}`)).toBeVisible();
      }
    }
  });

  test("should upload attachment", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Upload attachment
    await issuePage.attachmentButton.click();
    const fileInput = page.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: "test-document.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("fake-pdf-content"),
    });

    // Verify attachment uploaded
    await expect(page.getByText("test-document.pdf")).toBeVisible();
  });

  test("should delete issue", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    await issuePage.deleteButton.click();
    await page.getByRole("button", { name: /confirm|delete/i }).click();

    // Should redirect to issues list
    await expect(page).toHaveURL(new RegExp(`/projects/${projectId}/issues`));

    // Issue should not be visible
    await expect(page.getByText(testIssue.name)).not.toBeVisible();
  });

  test("should copy issue link", async ({ page, context }) => {
    await page.getByText(testIssue.name).click();

    // Grant clipboard permissions
    await context.grantPermissions(["clipboard-write"]);

    await issuePage.copyLinkButton.click();

    // Verify notification
    await expect(page.getByText(/copied/i)).toBeVisible();
  });

  test("should subscribe/unsubscribe to issue", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    // Subscribe
    await issuePage.subscribeButton.click();
    await expect(page.getByText(/subscribed/i)).toBeVisible();

    // Unsubscribe
    await issuePage.subscribeButton.click();
    await expect(page.getByText(/unsubscribed/i)).toBeVisible();
  });

  test("should link related issues", async ({ page }) => {
    // Create another issue
    const relatedIssue = generateTestData.issue();
    await issuePage.goto(projectId);
    await issuePage.createIssue({
      title: relatedIssue.name,
    });

    // Link issues
    await page.getByText(testIssue.name).click();

    const linkButton = page.getByRole("button", { name: /link.*issue/i });
    if (await linkButton.isVisible()) {
      await linkButton.click();

      // Select issue to link
      await page.getByText(relatedIssue.name).click();
      await page.getByRole("button", { name: /link/i }).click();

      // Verify link created
      await expect(page.getByText(/linked.*issue/i)).toBeVisible();
    }
  });

  test("should duplicate issue", async ({ page }) => {
    await page.getByText(testIssue.name).click();

    const moreButton = page.getByRole("button", { name: /more|actions/i });
    await moreButton.click();

    const duplicateOption = page.getByRole("menuitem", { name: /duplicate/i });
    if (await duplicateOption.isVisible()) {
      await duplicateOption.click();

      // Verify duplicate created
      await expect(page.getByText(`${testIssue.name} (copy)`)).toBeVisible();
    }
  });

  test("should move issue to another project", async ({ page }) => {
    // Create another project
    const targetProject = generateTestData.project();
    await projectPage.goto();
    await projectPage.createProject(targetProject);

    // Go back to issue
    await issuePage.goto(projectId);
    await page.getByText(testIssue.name).click();

    const moreButton = page.getByRole("button", { name: /more|actions/i });
    await moreButton.click();

    const moveOption = page.getByRole("menuitem", { name: /move/i });
    if (await moveOption.isVisible()) {
      await moveOption.click();

      // Select target project
      await page
        .getByRole("combobox", { name: /project/i })
        .selectOption(targetProject.name);
      await page.getByRole("button", { name: /move/i }).click();

      // Verify moved
      await expect(page.getByText(/moved.*successfully/i)).toBeVisible();
    }
  });
});

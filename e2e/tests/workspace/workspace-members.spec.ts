import { test, expect } from "../../fixtures/auth";
import { WorkspacePage } from "../../pages/WorkspacePage";
import { generateTestData } from "../../helpers/test-data";

test.describe("Workspace - Members Management", () => {
  let workspacePage: WorkspacePage;

  test.beforeEach(async ({ authenticatedPage, page }) => {
    workspacePage = new WorkspacePage(page);

    // Create workspace and go to members settings
    const workspace = generateTestData.workspace();
    await workspacePage.goto();
    await workspacePage.createWorkspace(workspace.name, workspace.slug);
    await workspacePage.gotoSettings();
    await workspacePage.membersTab.click();
  });

  test("should display members list @smoke", async ({ page }) => {
    // Should show current user as admin
    await expect(page.getByText(/admin/i)).toBeVisible();
    await expect(page.getByTestId("members-list")).toBeVisible();
  });

  test("should invite new member @critical", async ({ page }) => {
    const inviteEmail = generateTestData.user().email;

    await workspacePage.inviteMember(inviteEmail, "member");

    // Verify invite sent
    await expect(
      page.getByText(/invitation sent|invited successfully/i),
    ).toBeVisible();

    // Verify pending invite appears
    await expect(page.getByText(inviteEmail)).toBeVisible();
    await expect(page.getByText(/pending/i)).toBeVisible();
  });

  test("should invite members with different roles", async ({ page }) => {
    const roles = ["admin", "member", "viewer", "guest"] as const;

    for (const role of roles) {
      const email = generateTestData.user().email;
      await workspacePage.inviteMember(email, role);

      // Verify invite with role
      await expect(page.getByText(email)).toBeVisible();
      await expect(
        page
          .locator(`tr:has-text("${email}")`)
          .getByText(new RegExp(role, "i")),
      ).toBeVisible();
    }
  });

  test("should validate email when inviting", async ({ page }) => {
    await page.getByRole("button", { name: /invite/i }).click();

    // Try invalid email
    await page.getByPlaceholder(/email/i).fill("invalid-email");
    await page.getByRole("button", { name: /send.*invite/i }).click();

    // Should show validation error
    await expect(page.getByText(/valid.*email/i)).toBeVisible();
  });

  test("should handle duplicate invites", async ({ page }) => {
    const email = generateTestData.user().email;

    // Send first invite
    await workspacePage.inviteMember(email);

    // Try to send again
    await workspacePage.inviteMember(email);

    // Should show error
    await expect(page.getByText(/already invited|exists/i)).toBeVisible();
  });

  test("should update member role", async ({ page }) => {
    const email = generateTestData.user().email;

    // Invite as member
    await workspacePage.inviteMember(email, "member");

    // Update role
    const memberRow = page.locator(`tr:has-text("${email}")`);
    await memberRow.getByRole("button", { name: /member/i }).click();
    await page.getByRole("option", { name: /admin/i }).click();

    // Verify role updated
    await expect(memberRow.getByText(/admin/i)).toBeVisible();
  });

  test("should remove member from workspace", async ({ page }) => {
    const email = generateTestData.user().email;

    // Invite member
    await workspacePage.inviteMember(email);

    // Remove member
    const memberRow = page.locator(`tr:has-text("${email}")`);
    await memberRow.getByRole("button", { name: /remove|delete/i }).click();

    // Confirm removal
    await page.getByRole("button", { name: /confirm|remove/i }).click();

    // Verify removed
    await expect(page.getByText(email)).not.toBeVisible();
  });

  test("should cancel pending invite", async ({ page }) => {
    const email = generateTestData.user().email;

    // Send invite
    await workspacePage.inviteMember(email);

    // Cancel invite
    const inviteRow = page.locator(`tr:has-text("${email}")`);
    await inviteRow.getByRole("button", { name: /cancel|revoke/i }).click();

    // Confirm cancellation
    await page.getByRole("button", { name: /confirm|yes/i }).click();

    // Verify cancelled
    await expect(page.getByText(email)).not.toBeVisible();
  });

  test("should resend invite", async ({ page }) => {
    const email = generateTestData.user().email;

    // Send invite
    await workspacePage.inviteMember(email);

    // Resend invite
    const inviteRow = page.locator(`tr:has-text("${email}")`);
    await inviteRow.getByRole("button", { name: /resend/i }).click();

    // Verify resent
    await expect(page.getByText(/resent|sent again/i)).toBeVisible();
  });

  test("should search and filter members", async ({ page }) => {
    // Invite multiple members
    const members = [];
    for (let i = 0; i < 3; i++) {
      const email = generateTestData.user().email;
      members.push(email);
      await workspacePage.inviteMember(email);
    }

    // Search for specific member
    const searchInput = page.getByPlaceholder(/search.*members/i);
    await searchInput.fill(members[0]);

    // Should only show searched member
    await expect(page.getByText(members[0])).toBeVisible();
    await expect(page.getByText(members[1])).not.toBeVisible();
    await expect(page.getByText(members[2])).not.toBeVisible();

    // Clear search
    await searchInput.clear();

    // All should be visible again
    for (const email of members) {
      await expect(page.getByText(email)).toBeVisible();
    }
  });

  test("should bulk invite members", async ({ page }) => {
    const bulkInviteButton = page.getByRole("button", {
      name: /bulk.*invite/i,
    });

    if (await bulkInviteButton.isVisible()) {
      await bulkInviteButton.click();

      // Enter multiple emails
      const emails = Array.from(
        { length: 3 },
        () => generateTestData.user().email,
      );
      const emailsText = emails.join("\n");

      await page.getByRole("textbox", { name: /emails/i }).fill(emailsText);
      await page.getByRole("button", { name: /send.*invites/i }).click();

      // Verify all invited
      await expect(page.getByText(/3.*invitations sent/i)).toBeVisible();

      for (const email of emails) {
        await expect(page.getByText(email)).toBeVisible();
      }
    }
  });

  test("should prevent removing last admin", async ({ page }) => {
    // As the only admin, try to change own role or remove self
    const currentUserRow = page
      .locator("tr")
      .filter({ hasText: /admin/i })
      .first();

    // Try to change role
    const roleButton = currentUserRow.getByRole("button", { name: /admin/i });
    if (await roleButton.isEnabled()) {
      await roleButton.click();
      await page.getByRole("option", { name: /member/i }).click();

      // Should show error
      await expect(
        page.getByText(/last admin|at least one admin/i),
      ).toBeVisible();
    }
  });
});

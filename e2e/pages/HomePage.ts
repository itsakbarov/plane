import { Page, Locator } from "@playwright/test";

export class HomePage {
  readonly page: Page;
  readonly profileDropdown: Locator;
  readonly workspaceSelector: Locator;
  readonly createWorkspaceButton: Locator;
  readonly projectsList: Locator;
  readonly createProjectButton: Locator;
  readonly searchInput: Locator;
  readonly notificationBell: Locator;
  readonly helpButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.profileDropdown = page.getByRole("button", { name: /profile/i });
    this.workspaceSelector = page.getByTestId("workspace-selector");
    this.createWorkspaceButton = page.getByRole("button", {
      name: /create workspace/i,
    });
    this.projectsList = page.getByTestId("projects-list");
    this.createProjectButton = page.getByRole("button", {
      name: /create project/i,
    });
    this.searchInput = page.getByPlaceholder(/search/i);
    this.notificationBell = page.getByRole("button", {
      name: /notifications/i,
    });
    this.helpButton = page.getByRole("button", { name: /help/i });
  }

  async goto() {
    await this.page.goto("/");
    await this.page.waitForLoadState("networkidle");
  }

  async selectWorkspace(workspaceName: string) {
    await this.workspaceSelector.click();
    await this.page.getByText(workspaceName).click();
  }

  async createNewWorkspace() {
    await this.createWorkspaceButton.click();
  }

  async navigateToProject(projectName: string) {
    await this.page.getByText(projectName).click();
  }

  async searchFor(query: string) {
    await this.searchInput.fill(query);
    await this.page.keyboard.press("Enter");
  }

  async logout() {
    await this.profileDropdown.click();
    await this.page.getByRole("menuitem", { name: /logout/i }).click();
  }

  async isLoggedIn(): Promise<boolean> {
    return await this.profileDropdown.isVisible();
  }
}

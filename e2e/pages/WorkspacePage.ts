import { Page, Locator } from "@playwright/test";

export class WorkspacePage {
  readonly page: Page;

  // Navigation
  readonly workspaceDropdown: Locator;
  readonly settingsLink: Locator;
  readonly membersLink: Locator;
  readonly billingLink: Locator;

  // Create Workspace Modal
  readonly createWorkspaceButton: Locator;
  readonly workspaceNameInput: Locator;
  readonly workspaceSlugInput: Locator;
  readonly workspaceDescriptionInput: Locator;
  readonly workspaceLogoUpload: Locator;
  readonly createButton: Locator;
  readonly cancelButton: Locator;

  // Workspace List
  readonly workspaceList: Locator;
  readonly searchWorkspaceInput: Locator;

  // Settings
  readonly generalTab: Locator;
  readonly membersTab: Locator;
  readonly billingTab: Locator;
  readonly integrationsTab: Locator;
  readonly importExportTab: Locator;

  constructor(page: Page) {
    this.page = page;

    // Navigation
    this.workspaceDropdown = page.getByTestId("workspace-dropdown");
    this.settingsLink = page.getByRole("link", { name: /settings/i });
    this.membersLink = page.getByRole("link", { name: /members/i });
    this.billingLink = page.getByRole("link", { name: /billing/i });

    // Create Workspace Modal
    this.createWorkspaceButton = page.getByRole("button", {
      name: /create.*workspace/i,
    });
    this.workspaceNameInput = page.getByPlaceholder(/workspace.*name/i);
    this.workspaceSlugInput = page.getByPlaceholder(/workspace.*url|slug/i);
    this.workspaceDescriptionInput = page.getByPlaceholder(/description/i);
    this.workspaceLogoUpload = page.getByRole("button", {
      name: /upload.*logo|choose.*image/i,
    });
    this.createButton = page.getByRole("button", { name: /^create$/i });
    this.cancelButton = page.getByRole("button", { name: /cancel/i });

    // Workspace List
    this.workspaceList = page.getByTestId("workspace-list");
    this.searchWorkspaceInput = page.getByPlaceholder(/search.*workspace/i);

    // Settings Tabs
    this.generalTab = page.getByRole("tab", { name: /general/i });
    this.membersTab = page.getByRole("tab", { name: /members/i });
    this.billingTab = page.getByRole("tab", { name: /billing/i });
    this.integrationsTab = page.getByRole("tab", { name: /integrations/i });
    this.importExportTab = page.getByRole("tab", { name: /import.*export/i });
  }

  async goto() {
    await this.page.goto("/workspace");
  }

  async gotoSettings() {
    await this.page.goto("/workspace/settings");
  }

  async createWorkspace(name: string, slug?: string, description?: string) {
    await this.createWorkspaceButton.click();

    // Fill workspace details
    await this.workspaceNameInput.fill(name);

    if (slug) {
      await this.workspaceSlugInput.clear();
      await this.workspaceSlugInput.fill(slug);
    }

    if (description) {
      await this.workspaceDescriptionInput.fill(description);
    }

    // Submit
    await this.createButton.click();

    // Wait for workspace creation
    await this.page.waitForURL((url) => url.pathname.includes("/workspace/"));
  }

  async selectWorkspace(name: string) {
    await this.workspaceDropdown.click();
    await this.page.getByRole("option", { name }).click();
  }

  async searchWorkspace(query: string) {
    await this.searchWorkspaceInput.fill(query);
    await this.page.keyboard.press("Enter");
  }

  async inviteMember(
    email: string,
    role: "admin" | "member" | "viewer" | "guest" = "member",
  ) {
    await this.membersTab.click();
    await this.page.getByRole("button", { name: /invite/i }).click();

    // Fill invite form
    await this.page.getByPlaceholder(/email/i).fill(email);
    await this.page.getByRole("combobox", { name: /role/i }).selectOption(role);
    await this.page.getByRole("button", { name: /send.*invite/i }).click();
  }

  async updateWorkspaceSettings(settings: {
    name?: string;
    slug?: string;
    description?: string;
  }) {
    await this.generalTab.click();

    if (settings.name) {
      const nameInput = this.page.getByLabel(/workspace.*name/i);
      await nameInput.clear();
      await nameInput.fill(settings.name);
    }

    if (settings.slug) {
      const slugInput = this.page.getByLabel(/workspace.*url|slug/i);
      await slugInput.clear();
      await slugInput.fill(settings.slug);
    }

    if (settings.description) {
      const descInput = this.page.getByLabel(/description/i);
      await descInput.clear();
      await descInput.fill(settings.description);
    }

    await this.page.getByRole("button", { name: /save|update/i }).click();
  }

  async deleteWorkspace() {
    await this.generalTab.click();
    await this.page.getByRole("button", { name: /delete.*workspace/i }).click();

    // Confirm deletion
    const confirmButton = this.page
      .getByRole("button", { name: /confirm|delete/i })
      .last();
    await confirmButton.click();
  }

  async getWorkspaceCount(): Promise<number> {
    await this.workspaceDropdown.click();
    const workspaces = await this.page.getByRole("option").count();
    await this.page.keyboard.press("Escape"); // Close dropdown
    return workspaces;
  }

  async isWorkspaceActive(name: string): Promise<boolean> {
    const activeWorkspace = await this.workspaceDropdown.textContent();
    return activeWorkspace?.includes(name) || false;
  }
}

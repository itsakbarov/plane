import { Page, Locator } from "@playwright/test";

export class ProjectPage {
  readonly page: Page;

  // Navigation
  readonly projectsLink: Locator;
  readonly createProjectButton: Locator;
  readonly projectsList: Locator;
  readonly searchProjectInput: Locator;

  // Create Project Modal
  readonly projectNameInput: Locator;
  readonly projectIdentifierInput: Locator;
  readonly projectDescriptionInput: Locator;
  readonly projectNetworkSelect: Locator;
  readonly projectLeadSelect: Locator;
  readonly projectCoverUpload: Locator;
  readonly createButton: Locator;
  readonly cancelButton: Locator;

  // Project Sidebar
  readonly issuesLink: Locator;
  readonly cyclesLink: Locator;
  readonly modulesLink: Locator;
  readonly viewsLink: Locator;
  readonly pagesLink: Locator;
  readonly settingsLink: Locator;

  // Project Settings
  readonly generalTab: Locator;
  readonly membersTab: Locator;
  readonly featuresTab: Locator;
  readonly statesTab: Locator;
  readonly labelsTab: Locator;
  readonly integrationsTab: Locator;
  readonly estimatesTab: Locator;
  readonly automationsTab: Locator;

  constructor(page: Page) {
    this.page = page;

    // Navigation
    this.projectsLink = page.getByRole("link", { name: /projects/i });
    this.createProjectButton = page.getByRole("button", {
      name: /create.*project/i,
    });
    this.projectsList = page.getByTestId("projects-list");
    this.searchProjectInput = page.getByPlaceholder(/search.*project/i);

    // Create Project Modal
    this.projectNameInput = page.getByPlaceholder(/project.*name/i);
    this.projectIdentifierInput = page.getByPlaceholder(/identifier|key/i);
    this.projectDescriptionInput = page.getByPlaceholder(/description/i);
    this.projectNetworkSelect = page.getByRole("combobox", {
      name: /network|visibility/i,
    });
    this.projectLeadSelect = page.getByRole("combobox", { name: /lead/i });
    this.projectCoverUpload = page.getByRole("button", {
      name: /upload.*cover|choose.*image/i,
    });
    this.createButton = page.getByRole("button", { name: /^create$/i });
    this.cancelButton = page.getByRole("button", { name: /cancel/i });

    // Project Sidebar
    this.issuesLink = page.getByRole("link", { name: /issues/i });
    this.cyclesLink = page.getByRole("link", { name: /cycles/i });
    this.modulesLink = page.getByRole("link", { name: /modules/i });
    this.viewsLink = page.getByRole("link", { name: /views/i });
    this.pagesLink = page.getByRole("link", { name: /pages/i });
    this.settingsLink = page.getByRole("link", { name: /settings/i });

    // Project Settings Tabs
    this.generalTab = page.getByRole("tab", { name: /general/i });
    this.membersTab = page.getByRole("tab", { name: /members/i });
    this.featuresTab = page.getByRole("tab", { name: /features/i });
    this.statesTab = page.getByRole("tab", { name: /states/i });
    this.labelsTab = page.getByRole("tab", { name: /labels/i });
    this.integrationsTab = page.getByRole("tab", { name: /integrations/i });
    this.estimatesTab = page.getByRole("tab", { name: /estimates/i });
    this.automationsTab = page.getByRole("tab", { name: /automations/i });
  }

  async goto() {
    await this.page.goto("/projects");
  }

  async gotoProject(projectId: string) {
    await this.page.goto(`/projects/${projectId}`);
  }

  async gotoProjectSettings(projectId: string) {
    await this.page.goto(`/projects/${projectId}/settings`);
  }

  async createProject(data: {
    name: string;
    identifier?: string;
    description?: string;
    network?: "0" | "1" | "2"; // 0: Secret, 1: Public, 2: Private
    lead?: string;
  }) {
    await this.createProjectButton.click();

    // Fill project details
    await this.projectNameInput.fill(data.name);

    if (data.identifier) {
      await this.projectIdentifierInput.clear();
      await this.projectIdentifierInput.fill(data.identifier);
    }

    if (data.description) {
      await this.projectDescriptionInput.fill(data.description);
    }

    if (data.network) {
      await this.projectNetworkSelect.selectOption(data.network);
    }

    if (data.lead) {
      await this.projectLeadSelect.selectOption(data.lead);
    }

    // Submit
    await this.createButton.click();

    // Wait for project creation
    await this.page.waitForURL((url) => url.pathname.includes("/projects/"));
  }

  async updateProjectSettings(
    projectId: string,
    settings: {
      name?: string;
      identifier?: string;
      description?: string;
      network?: "0" | "1" | "2";
    },
  ) {
    await this.gotoProjectSettings(projectId);
    await this.generalTab.click();

    if (settings.name) {
      const nameInput = this.page.getByLabel(/project.*name/i);
      await nameInput.clear();
      await nameInput.fill(settings.name);
    }

    if (settings.identifier) {
      const identifierInput = this.page.getByLabel(/identifier/i);
      await identifierInput.clear();
      await identifierInput.fill(settings.identifier);
    }

    if (settings.description) {
      const descInput = this.page.getByLabel(/description/i);
      await descInput.clear();
      await descInput.fill(settings.description);
    }

    if (settings.network) {
      await this.page
        .getByLabel(/network|visibility/i)
        .selectOption(settings.network);
    }

    await this.page.getByRole("button", { name: /save|update/i }).click();
  }

  async deleteProject(projectId: string) {
    await this.gotoProjectSettings(projectId);
    await this.generalTab.click();

    // Scroll to danger zone
    await this.page.getByText(/danger zone/i).scrollIntoViewIfNeeded();
    await this.page.getByRole("button", { name: /delete.*project/i }).click();

    // Confirm deletion
    const confirmButton = this.page
      .getByRole("button", { name: /confirm|delete/i })
      .last();
    await confirmButton.click();
  }

  async addProjectMember(
    projectId: string,
    email: string,
    role: string = "member",
  ) {
    await this.gotoProjectSettings(projectId);
    await this.membersTab.click();

    await this.page.getByRole("button", { name: /add.*member/i }).click();
    await this.page.getByPlaceholder(/email/i).fill(email);
    await this.page.getByRole("combobox", { name: /role/i }).selectOption(role);
    await this.page.getByRole("button", { name: /add|invite/i }).click();
  }

  async toggleProjectFeature(
    projectId: string,
    feature: string,
    enabled: boolean,
  ) {
    await this.gotoProjectSettings(projectId);
    await this.featuresTab.click();

    const featureToggle = this.page
      .locator(`label:has-text("${feature}")`)
      .locator('input[type="checkbox"]');
    const isChecked = await featureToggle.isChecked();

    if (isChecked !== enabled) {
      await featureToggle.click();
    }
  }

  async searchProjects(query: string) {
    await this.searchProjectInput.fill(query);
    await this.page.keyboard.press("Enter");
  }

  async getProjectCount(): Promise<number> {
    await this.goto();
    return await this.projectsList.locator(".project-card").count();
  }

  async isProjectVisible(projectName: string): Promise<boolean> {
    await this.goto();
    return await this.page.getByText(projectName).isVisible();
  }

  async favoriteProject(projectName: string) {
    const projectCard = this.page.locator(".project-card", {
      hasText: projectName,
    });
    await projectCard.hover();
    await projectCard.getByRole("button", { name: /favorite|star/i }).click();
  }

  async archiveProject(projectId: string) {
    await this.gotoProjectSettings(projectId);
    await this.generalTab.click();

    await this.page.getByRole("button", { name: /archive/i }).click();
    await this.page.getByRole("button", { name: /confirm/i }).click();
  }
}

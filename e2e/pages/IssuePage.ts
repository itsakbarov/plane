import { Page, Locator } from "@playwright/test";

export class IssuePage {
  readonly page: Page;

  // Issue List
  readonly createIssueButton: Locator;
  readonly issuesList: Locator;
  readonly searchIssueInput: Locator;
  readonly filterButton: Locator;
  readonly viewSelector: Locator;
  readonly layoutSelector: Locator;

  // Create/Edit Issue Modal
  readonly issueTitleInput: Locator;
  readonly issueDescriptionEditor: Locator;
  readonly prioritySelector: Locator;
  readonly stateSelector: Locator;
  readonly assigneeSelector: Locator;
  readonly labelSelector: Locator;
  readonly estimateSelector: Locator;
  readonly dueDatePicker: Locator;
  readonly parentIssueSelector: Locator;
  readonly createButton: Locator;
  readonly updateButton: Locator;
  readonly cancelButton: Locator;

  // Issue Detail
  readonly issueTitle: Locator;
  readonly issueDescription: Locator;
  readonly editButton: Locator;
  readonly deleteButton: Locator;
  readonly copyLinkButton: Locator;
  readonly subscribeButton: Locator;
  readonly attachmentButton: Locator;
  readonly commentInput: Locator;
  readonly commentButton: Locator;
  readonly activityTab: Locator;
  readonly commentsTab: Locator;

  // Bulk Operations
  readonly bulkSelectCheckbox: Locator;
  readonly bulkActionsBar: Locator;
  readonly bulkDeleteButton: Locator;
  readonly bulkUpdateButton: Locator;
  readonly bulkMoveButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // Issue List
    this.createIssueButton = page.getByRole("button", {
      name: /create.*issue|new.*issue/i,
    });
    this.issuesList = page.getByTestId("issues-list");
    this.searchIssueInput = page.getByPlaceholder(/search.*issue/i);
    this.filterButton = page.getByRole("button", { name: /filter/i });
    this.viewSelector = page.getByTestId("view-selector");
    this.layoutSelector = page.getByTestId("layout-selector");

    // Create/Edit Issue Modal
    this.issueTitleInput = page.getByPlaceholder(/issue.*title|title/i);
    this.issueDescriptionEditor = page.getByRole("textbox", {
      name: /description/i,
    });
    this.prioritySelector = page.getByRole("combobox", { name: /priority/i });
    this.stateSelector = page.getByRole("combobox", { name: /state|status/i });
    this.assigneeSelector = page.getByRole("combobox", { name: /assignee/i });
    this.labelSelector = page.getByRole("combobox", { name: /label/i });
    this.estimateSelector = page.getByRole("combobox", { name: /estimate/i });
    this.dueDatePicker = page.getByRole("button", { name: /due.*date/i });
    this.parentIssueSelector = page.getByRole("combobox", { name: /parent/i });
    this.createButton = page.getByRole("button", { name: /^create$/i });
    this.updateButton = page.getByRole("button", { name: /^update$/i });
    this.cancelButton = page.getByRole("button", { name: /cancel/i });

    // Issue Detail
    this.issueTitle = page.getByTestId("issue-title");
    this.issueDescription = page.getByTestId("issue-description");
    this.editButton = page.getByRole("button", { name: /edit/i });
    this.deleteButton = page.getByRole("button", { name: /delete/i });
    this.copyLinkButton = page.getByRole("button", { name: /copy.*link/i });
    this.subscribeButton = page.getByRole("button", {
      name: /subscribe|watch/i,
    });
    this.attachmentButton = page.getByRole("button", {
      name: /attach|upload/i,
    });
    this.commentInput = page.getByPlaceholder(/add.*comment|comment/i);
    this.commentButton = page.getByRole("button", { name: /comment|post/i });
    this.activityTab = page.getByRole("tab", { name: /activity/i });
    this.commentsTab = page.getByRole("tab", { name: /comments/i });

    // Bulk Operations
    this.bulkSelectCheckbox = page.getByRole("checkbox", {
      name: /select.*all/i,
    });
    this.bulkActionsBar = page.getByTestId("bulk-actions-bar");
    this.bulkDeleteButton = page.getByRole("button", {
      name: /delete.*selected/i,
    });
    this.bulkUpdateButton = page.getByRole("button", {
      name: /update.*selected/i,
    });
    this.bulkMoveButton = page.getByRole("button", { name: /move.*selected/i });
  }

  async goto(projectId: string) {
    await this.page.goto(`/projects/${projectId}/issues`);
  }

  async gotoIssue(projectId: string, issueId: string) {
    await this.page.goto(`/projects/${projectId}/issues/${issueId}`);
  }

  async createIssue(data: {
    title: string;
    description?: string;
    priority?: string;
    state?: string;
    assignees?: string[];
    labels?: string[];
    estimate?: string;
    dueDate?: Date;
    parentIssue?: string;
  }) {
    await this.createIssueButton.click();

    // Fill issue details
    await this.issueTitleInput.fill(data.title);

    if (data.description) {
      await this.issueDescriptionEditor.fill(data.description);
    }

    if (data.priority) {
      await this.prioritySelector.selectOption(data.priority);
    }

    if (data.state) {
      await this.stateSelector.selectOption(data.state);
    }

    if (data.assignees && data.assignees.length > 0) {
      await this.assigneeSelector.click();
      for (const assignee of data.assignees) {
        await this.page.getByRole("option", { name: assignee }).click();
      }
      await this.page.keyboard.press("Escape");
    }

    if (data.labels && data.labels.length > 0) {
      await this.labelSelector.click();
      for (const label of data.labels) {
        await this.page.getByRole("option", { name: label }).click();
      }
      await this.page.keyboard.press("Escape");
    }

    if (data.estimate) {
      await this.estimateSelector.selectOption(data.estimate);
    }

    if (data.dueDate) {
      await this.dueDatePicker.click();
      // Select date from calendar
      const dateStr = data.dueDate.getDate().toString();
      await this.page.getByRole("button", { name: dateStr }).click();
    }

    if (data.parentIssue) {
      await this.parentIssueSelector.selectOption(data.parentIssue);
    }

    // Submit
    await this.createButton.click();

    // Wait for issue creation
    await this.page.waitForResponse(
      (resp) => resp.url().includes("/issues") && resp.status() === 201,
    );
  }

  async updateIssue(
    issueId: string,
    updates: Partial<{
      title: string;
      description: string;
      priority: string;
      state: string;
      assignees: string[];
      labels: string[];
      estimate: string;
      dueDate: Date;
    }>,
  ) {
    // Navigate to issue if not already there
    if (!this.page.url().includes(issueId)) {
      await this.page.click(`[data-issue-id="${issueId}"]`);
    }

    await this.editButton.click();

    if (updates.title) {
      await this.issueTitleInput.clear();
      await this.issueTitleInput.fill(updates.title);
    }

    if (updates.description) {
      await this.issueDescriptionEditor.clear();
      await this.issueDescriptionEditor.fill(updates.description);
    }

    if (updates.priority) {
      await this.prioritySelector.selectOption(updates.priority);
    }

    if (updates.state) {
      await this.stateSelector.selectOption(updates.state);
    }

    // Update other fields as needed...

    await this.updateButton.click();
  }

  async deleteIssue(issueId: string) {
    if (!this.page.url().includes(issueId)) {
      await this.page.click(`[data-issue-id="${issueId}"]`);
    }

    await this.deleteButton.click();
    await this.page.getByRole("button", { name: /confirm|delete/i }).click();
  }

  async addComment(comment: string) {
    await this.commentInput.fill(comment);
    await this.commentButton.click();

    // Wait for comment to be posted
    await this.page.waitForResponse(
      (resp) => resp.url().includes("/comments") && resp.status() === 201,
    );
  }

  async uploadAttachment(filePath: string) {
    await this.attachmentButton.click();

    const fileInput = this.page.locator('input[type="file"]');
    await fileInput.setInputFiles(filePath);

    // Wait for upload
    await this.page.waitForResponse(
      (resp) => resp.url().includes("/attachments") && resp.status() === 201,
    );
  }

  async filterIssues(filters: {
    priority?: string[];
    state?: string[];
    assignees?: string[];
    labels?: string[];
    createdBy?: string[];
  }) {
    await this.filterButton.click();

    if (filters.priority) {
      await this.page.getByRole("button", { name: /priority/i }).click();
      for (const priority of filters.priority) {
        await this.page.getByRole("checkbox", { name: priority }).check();
      }
    }

    if (filters.state) {
      await this.page.getByRole("button", { name: /state/i }).click();
      for (const state of filters.state) {
        await this.page.getByRole("checkbox", { name: state }).check();
      }
    }

    // Apply other filters...

    await this.page.getByRole("button", { name: /apply/i }).click();
  }

  async searchIssues(query: string) {
    await this.searchIssueInput.fill(query);
    await this.page.keyboard.press("Enter");
  }

  async changeLayout(
    layout: "list" | "kanban" | "calendar" | "spreadsheet" | "gantt",
  ) {
    await this.layoutSelector.click();
    await this.page.getByRole("option", { name: layout }).click();
  }

  async bulkDeleteIssues(issueIds: string[]) {
    // Select issues
    for (const id of issueIds) {
      await this.page
        .getByRole("checkbox", { name: `Select issue ${id}` })
        .check();
    }

    // Perform bulk delete
    await this.bulkDeleteButton.click();
    await this.page.getByRole("button", { name: /confirm/i }).click();
  }

  async getIssueCount(): Promise<number> {
    return await this.issuesList.locator("[data-issue-id]").count();
  }

  async isIssueVisible(issueTitle: string): Promise<boolean> {
    return await this.page.getByText(issueTitle).isVisible();
  }
}

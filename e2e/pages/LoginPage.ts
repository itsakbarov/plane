import { Page, Locator } from "@playwright/test";

export class LoginPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly signUpLink: Locator;
  readonly forgotPasswordLink: Locator;
  readonly googleLoginButton: Locator;
  readonly githubLoginButton: Locator;
  readonly magicLinkButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByPlaceholder(/email/i);
    this.passwordInput = page.getByPlaceholder(/password/i);
    this.submitButton = page.getByRole("button", { name: /sign in/i });
    this.signUpLink = page.getByRole("link", { name: /sign up/i });
    this.forgotPasswordLink = page.getByRole("link", {
      name: /forgot password/i,
    });
    this.googleLoginButton = page.getByRole("button", { name: /google/i });
    this.githubLoginButton = page.getByRole("button", { name: /github/i });
    this.magicLinkButton = page.getByRole("button", { name: /magic link/i });
    this.errorMessage = page.getByRole("alert");
  }

  async goto() {
    await this.page.goto("/auth/login");
    await this.page.waitForLoadState("networkidle");
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();

    // Wait for navigation after successful login
    await this.page.waitForURL((url) => !url.pathname.includes("/auth/login"), {
      timeout: 10000,
    });
  }

  async loginWithGoogle() {
    await this.googleLoginButton.click();
    // Handle OAuth flow
  }

  async loginWithGitHub() {
    await this.githubLoginButton.click();
    // Handle OAuth flow
  }

  async requestMagicLink(email: string) {
    await this.emailInput.fill(email);
    await this.magicLinkButton.click();
  }

  async isErrorVisible(): Promise<boolean> {
    return await this.errorMessage.isVisible();
  }

  async getErrorMessage(): Promise<string> {
    return (await this.errorMessage.textContent()) || "";
  }
}

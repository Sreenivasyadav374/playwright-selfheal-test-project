import { type Page } from '@playwright/test';
import { HealableLocator } from '../core/ui/HealableLocator';

export class LoginPage {
  readonly page: Page;
  
  // Define HealableLocator properties
  readonly usernameInput: HealableLocator;
  readonly passwordInput: HealableLocator;
  readonly loginButton: HealableLocator;
  readonly errorMessage: HealableLocator;

  constructor(page: Page) {
    this.page = page;

    // Instantiate HealableLocators with all necessary metadata
    this.usernameInput = new HealableLocator(page, __filename, {
        selector: '[data-test="username"]',
        propertyName: 'usernameInput',
        description: 'Username input'
    });
    this.passwordInput = new HealableLocator(page, __filename, {
        selector: '[data-test="password"]',
        propertyName: 'passwordInput',
        description: 'Password input'
    });
    this.loginButton = new HealableLocator(page, __filename, {
        selector: '[data-test="login-button"]',
        propertyName: 'loginButton',
        description: 'Login button',
        secondarySelectors: ['#login-button', 'input.submit-button']
    });
    this.errorMessage = new HealableLocator(page, __filename, {
        selector: 'h3[data-test="error"]',
        propertyName: 'errorMessage',
        description: 'Login error message'
    });
  }

  async goto() {
    await this.page.goto('/');
    await this.loginButton.toBeVisible();
  }

  async login(username: string, password: string) {
    // Action calls are now clean and simple
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}

import { type Page } from '@playwright/test';
import { HealableLocator } from '../core/ui/HealableLocator';

export class DashboardPage {
  readonly page: Page;

  // Define HealableLocator properties
  readonly profileLink: HealableLocator;
  readonly logoutButton: HealableLocator;
  readonly welcomeMessage: HealableLocator;

  constructor(page: Page) {
    this.page = page;

    this.profileLink = new HealableLocator(page, __filename, {
        selector: "a:has-text('Profile')",
        propertyName: 'profileLink',
        description: 'Profile link'
    });
    this.logoutButton = new HealableLocator(page, __filename, {
        selector: "button:has-text('Logout')",
        propertyName: 'logoutButton',
        description: 'Logout button'
    });
    this.welcomeMessage = new HealableLocator(page, __filename, {
        selector: 'h1.welcome-message',
        propertyName: 'welcomeMessage',
        description: 'Welcome message heading'
    });
  }

  async getWelcomeMessage() {
      return this.welcomeMessage.locator.textContent();
  }

  async navigateToProfile() {
      await this.profileLink.click();
  }

  async logout() {
      await this.logoutButton.click();
  }
}
import { type Page } from '@playwright/test';
import { HealableLocator } from '../core/ui/HealableLocator';

export class ProfilePage {
  readonly page: Page;

  // Define HealableLocator properties
  readonly fullNameInput: HealableLocator;
  readonly emailInput: HealableLocator;
  readonly saveButton: HealableLocator;
  readonly successMessage: HealableLocator;
  readonly validationError: HealableLocator;
  readonly pageHeading: HealableLocator;

  constructor(page: Page) {
    this.page = page;

    this.fullNameInput = new HealableLocator(page, __filename, {
        selector: 'input[name="fullName"]',
        propertyName: 'fullNameInput',
        description: 'Full Name input'
    });
    this.emailInput = new HealableLocator(page, __filename, {
        selector: 'input[name="email"]',
        propertyName: 'emailInput',
        description: 'Email input'
    });
    this.saveButton = new HealableLocator(page, __filename, {
        selector: "button:has-text('Save Changes')",
        propertyName: 'saveButton',
        description: 'Save Changes button'
    });
    this.successMessage = new HealableLocator(page, __filename, {
        selector: '.success-notification',
        propertyName: 'successMessage',
        description: 'Success notification message'
    });
    this.validationError = new HealableLocator(page, __filename, {
        selector: '.input-error',
        propertyName: 'validationError',
        description: 'Input validation error'
    });
    this.pageHeading = new HealableLocator(page, __filename, {
        selector: "h1:has-text('User Profile')",
        propertyName: 'pageHeading',
        description: 'User Profile page heading'
    });
  }

  async updateFullName(newName: string) {
    await this.fullNameInput.locator.clear(); // Clear is not a healed action, so we access the raw locator
    await this.fullNameInput.fill(newName);
    await this.saveButton.click();
  }

  async getSuccessMessage() {
      return this.successMessage.locator.textContent();
  }

  async getValidationError() {
      return this.validationError.locator.textContent();
  }
}
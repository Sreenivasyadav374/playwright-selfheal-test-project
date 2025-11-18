import { type Page } from '@playwright/test';
import { HealableLocator } from '../core/ui/HealableLocator';

export class CartPage {
  readonly page: Page;
  
  // Static locators
  readonly checkoutButton: HealableLocator;
  readonly pageTitle: HealableLocator;

  constructor(page: Page) {
    this.page = page;
    
    this.checkoutButton = new HealableLocator(page, __filename, {
        selector: '[data-test="checkout"]',
        propertyName: 'checkoutButton',
        description: 'Checkout button',
        // secondarySelectors: ['#checkout', 'button.checkout_button']
    });
    this.pageTitle = new HealableLocator(page, __filename, {
        selector: '.title',
        propertyName: 'pageTitle',
        description: 'Cart page title'
    });
  }
  
  // Method to generate a dynamic locator for a specific item in the cart
  getCartItemByName(itemName: string): HealableLocator {
    return new HealableLocator(this.page, __filename, {
      selector: `.cart_item:has-text("${itemName}")`,
      propertyName: `cartItem_${itemName.replace(/\s/g, '_')}`,
      description: `Cart item container for ${itemName}`,
      isDynamic: true
    });
  }

  // Method to generate a dynamic locator for the remove button of a specific item
  private getRemoveButtonForItem(itemName: string): HealableLocator {
    const itemContainerSelector = `.cart_item:has-text("${itemName}")`;
    return new HealableLocator(this.page, __filename, {
      selector: `${itemContainerSelector} button:has-text("Remove")`,
      propertyName: `removeButton_${itemName.replace(/\s/g, '_')}`,
      description: `Remove button for cart item ${itemName}`,
      isDynamic: true
    });
  }

  async removeItem(itemName: string) {
    await this.getRemoveButtonForItem(itemName).click();
  }

  async gotoCheckout() {
    await this.checkoutButton.click();
  }
}

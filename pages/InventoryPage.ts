import { type Page } from '@playwright/test';
import { HealableLocator } from '../core/ui/HealableLocator';

export class InventoryPage {
  readonly page: Page;

  // Static Healable Locators
  readonly burgerMenuButton: HealableLocator;
  readonly logoutLink: HealableLocator;
  readonly shoppingCartLink: HealableLocator;
  readonly pageTitle: HealableLocator;
  readonly shoppingCartBadge: HealableLocator;
  readonly inventoryItems: HealableLocator;

  constructor(page: Page) {
    this.page = page;
    
    this.pageTitle = new HealableLocator(page, __filename, {
        selector: '.title',
        propertyName: 'pageTitle',
        description: 'Page title'
    });
    this.shoppingCartBadge = new HealableLocator(page, __filename, {
        selector: '.shopping_cart_badge',
        propertyName: 'shoppingCartBadge',
        description: 'Shopping cart item count badge'
    });
    this.inventoryItems = new HealableLocator(page, __filename, {
        selector: '.inventory_item',
        propertyName: 'inventoryItems',
        description: 'All inventory items'
    });
    this.burgerMenuButton = new HealableLocator(page, __filename, {
        selector: '#react-burger-menu-btn',
        propertyName: 'burgerMenuButton',
        description: 'Burger menu button',
        // secondarySelectors: ['div.bm-burger-button > button']
    });
    this.logoutLink = new HealableLocator(page, __filename, {
        selector: '[data-test="logout-sidebar-link"]',
        propertyName: 'logoutLink',
        description: 'Logout sidebar link'
    });
    this.shoppingCartLink = new HealableLocator(page, __filename, {
        selector: '.shopping_cart_link',
        propertyName: 'shoppingCartLink',
        description: 'Shopping cart link'
    });
  }

  async logout() {
    await this.burgerMenuButton.click();
    await this.logoutLink.click();
  }
  
  // Method to generate a dynamic locator for the "Add to cart" button of a specific item
  private getAddToCartButton(itemName: string): HealableLocator {
    return new HealableLocator(this.page, __filename, {
        selector: `//div[contains(@class, 'inventory_item')][.//div[text()='${itemName}']]//button[text()='Add to cart']`,
        propertyName: `addToCartButtonFor_${itemName.replace(/\s/g, '_')}`,
        description: `Add to cart button for ${itemName}`,
        isDynamic: true // Flag to prevent auto-updating source code for this dynamic locator
    });
  }
  
  // Method to generate a dynamic locator for the "Remove" button of a specific item
  private getRemoveButton(itemName: string): HealableLocator {
    return new HealableLocator(this.page, __filename, {
        selector: `//div[contains(@class, 'inventory_item')][.//div[text()='${itemName}']]//button[text()='Remove']`,
        propertyName: `removeButtonFor_${itemName.replace(/\s/g, '_')}`,
        description: `Remove button for ${itemName}`,
        isDynamic: true
    });
  }

  async addItemToCart(itemName: string) {
    await this.getAddToCartButton(itemName).click();
  }

  async removeItemFromCart(itemName: string) {
    await this.getRemoveButton(itemName).click();
  }
  
  async navigateToCart() {
    await this.shoppingCartLink.click();
  }
}

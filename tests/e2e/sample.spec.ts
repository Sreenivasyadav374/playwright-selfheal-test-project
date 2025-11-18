import { type Page } from '@playwright/test';
import { test, expect } from '../../core/fixtures/BaseTest';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { CartPage } from '../../pages/CartPage';
import { standardUser, lockedOutUser, invalidCredentials } from '../../data/credentials';

// Page object variables
let page: Page;
let loginPage: LoginPage;
let inventoryPage: InventoryPage;
let cartPage: CartPage;

const backpack = 'Sauce Labs Backpack';
const bikeLight = 'Sauce Labs Bike Light';
const onesie = 'Sauce Labs Onesie';

test.describe('Sauce Demo E2E Tests', () => {
  // Runs before each test for better isolation
  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    cartPage = new CartPage(page);
    await loginPage.goto();
  });

  // Runs after each test to clean up
  test.afterEach(async () => {
    await page.close();
  });

  test('[TC-001] Verify successful login with valid credentials', async () => {
    await test.step('Enter valid credentials and login', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
    });

    await test.step('Verify user is redirected to the inventory page', async () => {
      await expect(page).toHaveURL(/.*inventory.html/);
      await inventoryPage.pageTitle.toHaveText('Products');
    });
  });

  test('[TC-002] Verify unsuccessful login with a locked-out user', async () => {
    await test.step('Enter locked-out user credentials', async () => {
      await loginPage.login(lockedOutUser.username, lockedOutUser.password);
    });

    await test.step('Verify error message is displayed', async () => {
      await loginPage.errorMessage.toBeVisible();
      await loginPage.errorMessage.toContainText('Sorry, this user has been locked out.');
    });
  });

  test('[TC-003] Verify unsuccessful login with invalid password', async () => {
    await test.step('Enter invalid password and attempt login', async () => {
      await loginPage.login(invalidCredentials.username, invalidCredentials.password);
    });

    await test.step('Verify error message is displayed', async () => {
      await loginPage.errorMessage.toBeVisible();
      await loginPage.errorMessage.toContainText('Username and password do not match any user in this service');
    });
  });

  test('[TC-004] Verify user can log out successfully', async () => {
    await test.step('Login with a valid user', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
      await expect(page).toHaveURL(/.*inventory.html/);
    });

    await test.step('Click logout button', async () => {
      await inventoryPage.logout();
    });

    await test.step('Verify user is redirected to the login page', async () => {
      await expect(page).toHaveURL('/');
      await loginPage.loginButton.toBeVisible();
    });
  });

  test('[TC-005] Verify user can add a single item to the cart', async () => {
    await test.step('Login with a valid user', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
    });

    await test.step('Add backpack to cart', async () => {
      await inventoryPage.addItemToCart(backpack);
    });
    
    await test.step('Verify cart badge shows 1 item', async () => {
      await inventoryPage.shoppingCartBadge.toHaveText('1');
    });
  });

  test('[TC-006] Verify user can add multiple items to the cart', async () => {
    await test.step('Login with a valid user', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
    });

    await test.step('Add two items to cart', async () => {
      await inventoryPage.addItemToCart(backpack);
      await inventoryPage.addItemToCart(bikeLight);
    });

    await test.step('Verify cart badge shows 2 items', async () => {
      await inventoryPage.shoppingCartBadge.toHaveText('2');
    });
  });

  test('[TC-007] Verify item added to cart is visible on the cart page', async () => {
    await test.step('Login and add an item to the cart', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
      await inventoryPage.addItemToCart(onesie);
    });

    await test.step('Navigate to the cart page', async () => {
      await inventoryPage.navigateToCart();
    });

    await test.step('Verify the correct item is in the cart', async () => {
      await expect(page).toHaveURL(/.*cart.html/);
      const cartItem = cartPage.getCartItemByName(onesie);
      await cartItem.toBeVisible();
    });
  });

  test('[TC-008] Verify user can remove an item from the Inventory page', async () => {
    await test.step('Login and add an item to the cart', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
      await inventoryPage.addItemToCart(backpack);
      await inventoryPage.shoppingCartBadge.toHaveText('1');
    });

    await test.step('Remove the item from the inventory page', async () => {
      await inventoryPage.removeItemFromCart(backpack);
    });

    await test.step('Verify cart badge is no longer visible', async () => {
      // Negative assertions like .not are not self-healing and still use the raw locator
      await expect(inventoryPage.shoppingCartBadge.locator).not.toBeVisible();
    });
  });
  
  test('[TC-009] Verify user can remove an item from the Cart page', async () => {
    await test.step('Login and add an item to the cart', async () => {
      await loginPage.login(standardUser.username, standardUser.password);
      await inventoryPage.addItemToCart(bikeLight);
    });

    await test.step('Navigate to cart and verify item is present', async () => {
      await inventoryPage.navigateToCart();
      const cartItem = cartPage.getCartItemByName(bikeLight);
      await cartItem.toBeVisible();
    });

    await test.step('Remove item from the cart', async () => {
      await cartPage.removeItem(bikeLight);
    });

    await test.step('Verify the item is no longer in the cart', async () => {
      const cartItem = cartPage.getCartItemByName(bikeLight);
      // Negative assertions are not self-healing
      await expect(cartItem.locator).not.toBeVisible();
    });
  });

  test('[TC-010] Verify the number of items on the inventory page', async () => {
    await test.step('Login with a valid user', async () => {
        await loginPage.login(standardUser.username, standardUser.password);
        await page.waitForURL(/.*inventory.html/);
    });

    await test.step('Count the number of inventory items', async () => {
        await inventoryPage.inventoryItems.toHaveCount(6);
    });
  });
});


import { test as base, expect } from '@playwright/test';

// This file can be extended with custom fixtures if needed.
// For example, you could create a fixture that automatically logs in a user.
// See https://playwright.dev/docs/test-fixtures for more information.

// For now, we are just re-exporting the base test and expect to match the requested import structure.
export const test = base;
export { expect };

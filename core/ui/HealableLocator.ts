import { type Locator, type Page, expect } from '@playwright/test';
import { getAISuggestedLocator } from '../utils/aiSelfHeal';
import * as fs from 'fs';

interface HealableLocatorOptions {
    selector: string;
    propertyName: string;
    description: string;
    isDynamic?: boolean; // Flag to indicate if the selector is generated at runtime
    secondarySelectors?: string[]; // Optional array of other known-good selectors
}

export class HealableLocator {
    private readonly page: Page;
    private _locator: Locator;
    private readonly sourceFilePath: string;
    private readonly options: HealableLocatorOptions;
    private currentSelector: string;

    constructor(page: Page, sourceFilePath: string, options: HealableLocatorOptions) {
        this.page = page;
        this.sourceFilePath = sourceFilePath;
        this.options = options;
        this.currentSelector = options.selector;
        // The locator now correctly handles multiple elements by default.
        // Actions like .click() will use .first() internally.
        this._locator = this.page.locator(this.currentSelector);
    }

    /**
     * Provides access to the underlying Playwright locator for advanced or negative assertions.
     */
    public get locator(): Locator {
        return this._locator;
    }

    // --- SELF-HEALING ACTIONS ---

    async click() {
        try {
            await this.locator.first().click({ timeout: 3000 });
        } catch (error) {
            console.warn(`[HealableLocator] Primary click failed for: "${this.options.description}" (${this.currentSelector}). Attempting to heal...`);
            const healed = await this.attemptHeal(
                (sel) => this.page.locator(sel).first().click({ timeout: 2000 })
            );
            if (!healed) {
                throw new Error(`Failed to click element: "${this.options.description}". Original error: ${error}`);
            }
        }
    }

    async fill(value: string) {
        try {
            await this.locator.first().fill(value, { timeout: 3000 });
        } catch (error) {
            console.warn(`[HealableLocator] Primary fill failed for: "${this.options.description}" (${this.currentSelector}). Attempting to heal...`);
            const healed = await this.attemptHeal(
                (sel) => this.page.locator(sel).first().fill(value, { timeout: 2000 })
            );
            if (!healed) {
                throw new Error(`Failed to fill element: "${this.options.description}". Original error: ${error}`);
            }
        }
    }

    // --- SELF-HEALING ASSERTIONS ---

    async toBeVisible() {
        try {
            await expect(this.locator.first()).toBeVisible({ timeout: 3000 });
        } catch (error) {
            console.warn(`[Healable Assert] 'toBeVisible' failed for "${this.options.description}". Attempting to heal...`);
            const healed = await this.attemptHeal(
                async (sel) => await expect(this.page.locator(sel).first()).toBeVisible({ timeout: 2000 })
            );
            if (!healed) { throw error; } // Re-throw original error if heal fails
        }
    }

    async toHaveText(expected: string | RegExp) {
        try {
            await expect(this.locator.first()).toHaveText(expected, { timeout: 3000 });
        } catch (error) {
            console.warn(`[Healable Assert] 'toHaveText' failed for "${this.options.description}". Attempting to heal...`);
            const healed = await this.attemptHeal(
                async (sel) => await expect(this.page.locator(sel).first()).toHaveText(expected, { timeout: 2000 })
            );
            if (!healed) { throw error; }
        }
    }
    
    async toContainText(expected: string | RegExp | Array<string | RegExp>) {
        try {
            await expect(this.locator.first()).toContainText(expected, { timeout: 3000 });
        } catch (error) {
            console.warn(`[Healable Assert] 'toContainText' failed for "${this.options.description}". Attempting to heal...`);
            const healed = await this.attemptHeal(
                async (sel) => await expect(this.page.locator(sel).first()).toContainText(expected, { timeout: 2000 })
            );
            if (!healed) { throw error; }
        }
    }

    async toHaveCount(expected: number) {
        try {
            await expect(this.locator).toHaveCount(expected, { timeout: 3000 });
        } catch (error) {
            console.warn(`[Healable Assert] 'toHaveCount' failed for "${this.options.description}". Attempting to heal...`);
            const healed = await this.attemptHeal(
                async (sel) => await expect(this.page.locator(sel)).toHaveCount(expected, { timeout: 2000 })
            );
            if (!healed) { throw error; }
        }
    }

    // --- HEALING LOGIC ---

    private async attemptHeal(action: (selector: string) => Promise<void>): Promise<boolean> {
        try {
            const dom = await this.page.content();
            const aiSuggestionsRaw = await getAISuggestedLocator(
                dom, 
                this.options.description, 
                this.currentSelector,
                this.options.secondarySelectors
            );

            if (!aiSuggestionsRaw) {
                console.warn(`[AI Self-Healing] No suggestions returned for "${this.options.description}".`);
                return false;
            }

            const aiSuggestions = aiSuggestionsRaw.split(',').map(s => s.trim()).filter(Boolean);
            console.log(`[AI-SUGGESTED SELECTORS] for "${this.options.description}":`, aiSuggestions);

            for (const suggestedSelector of aiSuggestions) {
                try {
                    await action(suggestedSelector);
                    console.log(`[AI Self-Healing] ✓ Action/Assertion succeeded with alternative selector: ${suggestedSelector}`);
                    
                    this.currentSelector = suggestedSelector;
                    this._locator = this.page.locator(this.currentSelector);

                    await this.updateLocatorInSource(suggestedSelector);
                    return true; // Success
                } catch (altError) {
                    console.warn(`[AI Self-Healing] ✗ Failed with selector: ${suggestedSelector}`);
                }
            }

            console.warn(`[AI Self-Healing] No working alternatives found for "${this.options.description}".`);
            return false;
        } catch (aiError) {
            console.error(`[AI Self-Healing] Error during AI locator suggestion process:`, aiError);
            return false;
        }
    }
    
private updateLocatorInSource(newSelector: string) {
  if (this.options.isDynamic) {
    console.log(`[AI Auto-Update] Skipping source update for dynamic locator "${this.options.propertyName}".`);
    return;
  }

  try {
    let content = fs.readFileSync(this.sourceFilePath, 'utf-8');
    
    // Find the property pattern
    const propertyPattern = `this.${this.options.propertyName}`;
    const propertyIndex = content.indexOf(propertyPattern);
    
    if (propertyIndex === -1) {
      console.error(`[AI Auto-Update] Could not find property "${propertyPattern}".`);
      return;
    }
    
    // Find "selector:" after the property
    const selectorKeyIndex = content.indexOf('selector:', propertyIndex);
    if (selectorKeyIndex === -1) {
      console.error(`[AI Auto-Update] Could not find "selector:" after property.`);
      return;
    }
    
    // Find the opening quote after "selector:"
    const afterSelector = content.substring(selectorKeyIndex);
    const quoteMatch = afterSelector.match(/selector:\s*(['"`])/);
    if (!quoteMatch) {
      console.error(`[AI Auto-Update] Could not find opening quote.`);
      return;
    }
    
    const quote = quoteMatch[1];
    const startQuoteIndex = selectorKeyIndex + afterSelector.indexOf(quote);
    
    // Find the closing quote (handling escaped quotes with backslash)
    let endQuoteIndex = startQuoteIndex + 1;
    let foundClosing = false;
    
    while (endQuoteIndex < content.length) {
      if (content[endQuoteIndex] === quote) {
        // Check if it's escaped by counting preceding backslashes
        let backslashCount = 0;
        let checkIndex = endQuoteIndex - 1;
        while (checkIndex >= 0 && content[checkIndex] === '\\') {
          backslashCount++;
          checkIndex--;
        }
        
        // If even number of backslashes (or zero), the quote is not escaped
        if (backslashCount % 2 === 0) {
          foundClosing = true;
          break;
        }
      }
      endQuoteIndex++;
    }
    
    if (!foundClosing) {
      console.error(`[AI Auto-Update] Could not find closing quote.`);
      return;
    }
    
    const oldSelector = content.substring(startQuoteIndex + 1, endQuoteIndex);
    console.log(`[AI Auto-Update] Found old selector: ${oldSelector}`);
    console.log(`[AI Auto-Update] Replacing with new: ${newSelector}`);
    
    // Escape the new selector properly for the file (escape internal quotes)
    let escapedNewSelector = newSelector;
    if (quote === '"') {
      escapedNewSelector = newSelector.replace(/"/g, '\\"');
    } else if (quote === "'") {
      escapedNewSelector = newSelector.replace(/'/g, "\\'");
    }
    
    // Build updated content
    const updatedContent = 
      content.substring(0, startQuoteIndex + 1) + 
      escapedNewSelector + 
      content.substring(endQuoteIndex);
    
    fs.writeFileSync(this.sourceFilePath, updatedContent, 'utf-8');
    console.log(`[AI Auto-Update] ✓ Successfully updated "${this.options.propertyName}"!`);
    
  } catch (error) {
    console.error(`[AI Auto-Update] ✗ Error:`, error);
  }
}
}

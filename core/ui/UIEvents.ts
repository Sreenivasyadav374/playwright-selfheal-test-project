import { type Page } from '@playwright/test';
import { getAISuggestedLocator } from '../utils/aiSelfHeal';
import * as fs from 'fs';

export class UIEvents {
  readonly page: Page;
  private readonly sourceFilePath: string;

  constructor(page: Page, sourceFilePath: string) {
    this.page = page;
    this.sourceFilePath = sourceFilePath;
  }

  async click(selector: string, propertyName: string, description: string) {
    try {
      await this.page.locator(selector).first().click({ timeout: 3000 });
    } catch (error) {
      console.warn(`[UIEvents] Primary locator failed for: "${description}" (${selector}). Fetching AI suggestions...`);
      const healed = await this.attemptHeal(selector, propertyName, description, (sel) => this.page.locator(sel).first().click({ timeout: 2000 }));
      if (!healed) {
        throw new Error(`Failed to click element: "${description}" (${selector}). Original error: ${error}`);
      }
    }
  }

  async fill(selector: string, propertyName: string, value: string, description: string) {
    try {
      await this.page.locator(selector).first().fill(value, { timeout: 3000 });
    } catch (error) {
      console.warn(`[UIEvents] Primary locator failed for: "${description}" (${selector}). Fetching AI suggestions...`);
      const healed = await this.attemptHeal(selector, propertyName, description, (sel) => this.page.locator(sel).first().fill(value, { timeout: 2000 }));
       if (!healed) {
        throw new Error(`Failed to fill element: "${description}" (${selector}). Original error: ${error}`);
      }
    }
  }

  private async attemptHeal(failedSelector: string, propertyName: string, description: string, action: (selector: string) => Promise<void>): Promise<boolean> {
      try {
        const dom = await this.page.content();
        const aiSuggestionsRaw = await getAISuggestedLocator(dom, description, failedSelector);
        
        if (!aiSuggestionsRaw) {
          console.warn(`[AI-SUGGESTED SELECTORS] No suggestions returned for "${description}".`);
          return false;
        }

        const aiSuggestions = aiSuggestionsRaw.split(',').map(s => s.trim()).filter(Boolean);
        console.log(`[AI-SUGGESTED SELECTORS] for "${description}":`, aiSuggestions);

        for (const suggestedSelector of aiSuggestions) {
          try {
            await action(suggestedSelector);
            console.log(`[AI Self-Healing] ✓ Action succeeded with alternative selector: ${suggestedSelector}`);
            await this.updateLocatorInSource(propertyName, suggestedSelector);
            return true; // Success
          } catch (altError) {
            console.warn(`[AI Self-Healing] ✗ Failed with selector: ${suggestedSelector}`);
          }
        }
        
        console.warn(`[AI-SUGGESTED SELECTORS] No working alternatives found for "${description}".`);
        return false;
      } catch (aiError) {
        console.error(`[AI-SUGGESTED SELECTORS] Error during AI locator suggestion:`, aiError);
        return false;
      }
  }
  
  private updateLocatorInSource(propertyName: string, newSelector: string) {
    try {
        let content = fs.readFileSync(this.sourceFilePath, 'utf-8');
        
        // Regex to find the line where the selector property is defined.
        // It looks for "readonly propertyNameSelector" and captures the full line.
        const regex = new RegExp(`(readonly\\s+${propertyName}\\s*=\\s*)['"].*['"];`, 'g');

        if (!regex.test(content)) {
            console.warn(`[AI Auto-Update] Could not find locator definition for "${propertyName}" in ${this.sourceFilePath}. Manual update may be required.`);
            return;
        }
        
        // Replace the old selector string with the new one
        const updatedContent = content.replace(regex, `$1'${newSelector}';`);
        
        fs.writeFileSync(this.sourceFilePath, updatedContent, 'utf-8');
        console.log(`[AI Auto-Update] ✓ Successfully updated "${propertyName}" in ${this.sourceFilePath} to use new selector: "${newSelector}"`);
    } catch (error) {
        console.error(`[AI Auto-Update] ✗ Failed to update locator in source for "${propertyName}". Error:`, error);
    }
  }
}
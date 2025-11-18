import { GoogleGenAI } from '@google/genai';

export async function getAISuggestedLocator(
  dom: string,
  context: string,
  failedSelector?: string,
  secondarySelectors?: string[]
): Promise<string | null> {
  // if (!process.env.API_KEY) {
  //   console.error('[AI Self-Healing] Gemini API key is not set in environment variables (API_KEY).');
  //   return null;
  // }

  const ai = new GoogleGenAI({ apiKey:"AIzaSyAMPKq9jl9dKKvOCHhHE5UuVfYoCX-YVUE"});
  const reducedDOM = reduceDOM(dom, context);

  const secondarySelectorsPrompt =
    secondarySelectors && secondarySelectors.length > 0
      ? `
PREVIOUSLY WORKING/RELATED SELECTORS:
${secondarySelectors.map((s) => `- ${s}`).join('\n')}
`
      : '';

  const prompt = `You are a Playwright test automation expert. Find 3 highly accurate alternative CSS selectors for a failed element.

${failedSelector ? `ORIGINAL FAILED SELECTOR: "${failedSelector}"` : ''}${secondarySelectorsPrompt}
ELEMENT DESCRIPTION: "${context}"

DOM SNAPSHOT (relevant sections):
${reducedDOM}

ANALYSIS REQUIREMENTS:
Look for elements matching these patterns:
1. Text content matching: "${context}"
2. Button/input/link with similar purpose or label
3. Interactive elements (buttons, links, inputs, anchors)
4. Navigation items, menu items, form fields, tabs
5. Elements with stable attributes (data-testid, id, aria-label, name)

SELECTOR REQUIREMENTS:
- Return EXACTLY 3 selectors (comma-separated, no explanations or extra text)
- Prioritize stability: data-testid > id > aria-label > role + name > text content > class (non-dynamic only)
- Avoid: generated hash classes (e.g., cds-button_d31f907ef0409c864923743d52a7cd50), dynamic IDs, UUIDs, timestamps, deep nesting (>4 levels)
- Prefer Playwright-friendly selectors when possible
- Include semantic HTML attributes where available
- Ensure selectors are specific enough to match only ONE element

GOOD SELECTOR PATTERNS:
- [data-testid="activity-log-button"]
- button:has-text("Activity Log")
- [aria-label="Activity Log"]
- a[href*="activity-log"]
- input[name="email"]
- #unique-stable-id
- button.primary-btn:has-text("Submit")

BAD SELECTOR PATTERNS (AVOID):
- .cds-button_d31f907ef0409c864923743d52a7cd50 (hash classes)
- #element-12345-67890 (dynamic IDs)
- div > div > div > div > button (too deep)
- [class*="random-hash"]

REAL EXAMPLES FROM OUR APP:
Failed: getByTestId('old-button-id')
Good alternatives: [data-testid="new-button-id"], button:has-text("Submit"), [aria-label="Submit button"]

FORMAT: Return ONLY comma-separated selectors with NO additional text or explanations.

RESPONSE:`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const rawSuggestions = response.text.trim();
    const cleanedSuggestions = rawSuggestions
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.includes('_d31f907ef') && !s.match(/[a-f0-9]{8}-[a-f0-9]{4}/) && !s.match(/\d{10,}/))
      .join(', ');

    console.log('[AI-SUGGESTED SELECTORS] Raw:', rawSuggestions, 'Cleaned:', cleanedSuggestions);
    return cleanedSuggestions;
  } catch (error) {
    console.error('AI locator suggestion failed:', error);
    return null;
  }
}

function reduceDOM(dom: string, context: string): string {
  try {
    let cleanDOM = dom
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    const searchTerms = context.toLowerCase().split(/\s+/).filter((term) => term.length > 2);
    const relevantSections = extractRelevantSections(cleanDOM, searchTerms);
    if (relevantSections.length > 0) {
      cleanDOM = relevantSections.join('\n');
    }

    const maxLength = 8000;
    if (cleanDOM.length > maxLength) {
      cleanDOM = cleanDOM.substring(0, maxLength - 3) + '...';
    }

    return cleanDOM;
  } catch (error) {
    console.error('Error reducing DOM:', error);
    return dom.substring(0, 10000);
  }
}

function extractRelevantSections(dom: string, searchTerms: string[]): string[] {
  const relevantSections: string[] = [];
  const patterns = [
    /<nav[^>]*>[\s\S]*?<\/nav>/gi,
    /<div[^>]*class="[^"]*nav[^"]*"[^>]*>[\s\S]*?<\/div>/gi,
    /<section[^>]*>[\s\S]*?<\/section>/gi,
    /<main[^>]*>[\s\S]*?<\/main>/gi,
    /<form[^>]*>[\s\S]*?<\/form>/gi,
    /<button[^>]*>[\s\S]*?<\/button>/gi,
    /<a[^>]*>[\s\S]*?<\/a>/gi,
  ];

  for (const pattern of patterns) {
    const matches = dom.match(pattern) || [];
    for (const match of matches) {
      if (searchTerms.some((term) => match.toLowerCase().includes(term))) {
        relevantSections.push(match);
      }
    }
  }

  return relevantSections;
}

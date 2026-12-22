import { Locator, Page } from '@playwright/test';

/**
 * The global search dialog opened from the global headbar.
 */
export class GlobalSearch {
    public readonly searchInput: Locator;
    public readonly results: Locator;
    public readonly noResults: Locator;
    private readonly searchButton: Locator;

    public constructor(public readonly page: Page) {
        // The search button carries an invalid role="Search" in the app, so getByRole does not match it.
        this.searchButton = page.locator(`button[aria-label="Global search"]`);
        this.searchInput = page.getByPlaceholder(`Search`);
        this.results = page.locator(`.search-results-category`);
        this.noResults = page.locator(`h3.search-no-results`);
    }

    public async open() {
        await this.searchButton.click();
    }
}

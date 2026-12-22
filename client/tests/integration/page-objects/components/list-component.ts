import { Locator, Page } from '@playwright/test';

export class ListComponent {
    readonly page: Page;
    readonly osList: Locator;

    public constructor(page: Page, osList?: Locator) {
        this.page = page;
        this.osList = osList || page.locator('os-list').first();
    }

    getRowByText(name: string): Locator {
        return this.osList.locator('.scrolling-table-row', { hasText: name });
    }

    getRowByUrl(url: string): Locator {
        return this.osList.locator('.scrolling-table-row', { has: this.osList.locator(`a[href="${url}"]`) });
    }

    /**
     * Lists scroll virtually and only render the visible rows, so filtering
     * through the search bar is the reliable way to reach a specific row.
     */
    async searchFor(value: string) {
        await this.page.getByPlaceholder(`Search`).fill(value);
    }

    async openRowMenu(row: Locator) {
        await row.scrollIntoViewIfNeeded();
        await row.locator('button.mat-mdc-menu-trigger').click();
    }

    async clickMenuItem(entry: string) {
        await this.page.locator('.mat-mdc-menu-content button', { hasText: entry }).first().click();
    }
}

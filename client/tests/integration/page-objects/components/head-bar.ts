import { Locator, Page } from '@playwright/test';

/**
 * The head bar displayed on top of list and detail pages.
 * The main action button is labeled with the page's action tooltip
 * (e.g. 'New account', 'New committee', 'New topic', 'Edit').
 */
export class HeadBar {
    public readonly saveButton: Locator;
    public readonly closeButton: Locator;
    public readonly backButton: Locator;
    private readonly toolbar: Locator;

    public constructor(page: Page) {
        this.toolbar = page.locator(`.sticky-toolbar`);
        this.saveButton = this.toolbar.getByRole(`button`, { name: `Save`, exact: true });
        this.closeButton = this.toolbar.getByRole(`button`, { name: `Close`, exact: true });
        this.backButton = this.toolbar.getByRole(`button`, { name: `Back`, exact: true });
    }

    public mainButton(action: string): Locator {
        return this.toolbar.getByRole(`button`, { name: action, exact: true });
    }
}

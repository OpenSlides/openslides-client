import { Locator, Page } from '@playwright/test';

/**
 * The account button in the global headbar including its menu.
 */
export class AccountButton {
    public readonly trigger: Locator;
    public readonly logoutButton: Locator;

    public constructor(public readonly page: Page) {
        this.trigger = page.locator(`button.accountButton`);
        this.logoutButton = page.getByRole(`menuitem`, { name: `Logout`, exact: true });
    }

    public async openMenu() {
        await this.trigger.click();
    }

    public async logout() {
        await this.openMenu();
        await this.logoutButton.click();
    }
}

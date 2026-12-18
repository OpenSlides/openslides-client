import { Locator, Page } from '@playwright/test';

/**
 * The login page.
 */
export class LoginPage {
    public readonly internalLoginToggle: Locator;
    public readonly usernameInput: Locator;
    public readonly passwordInput: Locator;
    public readonly loginButton: Locator;

    public constructor(public readonly page: Page) {
        this.internalLoginToggle = page.getByText(`Internal login`);
        this.usernameInput = page.getByLabel(`Username`);
        this.passwordInput = page.getByLabel(`Password`);
        this.loginButton = page.getByRole(`button`, { name: `Login`, exact: true });
    }

    public async goto() {
        await this.page.goto(`/login`);
    }

    public async expandInternalLogin() {
        await this.internalLoginToggle.click();
    }

    public async signIn(username: string, password: string) {
        await this.usernameInput.fill(username);
        await this.passwordInput.fill(password);
        await this.loginButton.click();
    }
}

import { expect, test } from '@playwright/test';

import { login, logout } from './helpers/auth';
import {
    createAccount,
    createMeeting,
    deleteAccounts,
    deleteCommittees,
    deleteMeetings,
    updateOrganization
} from './helpers/request';
import { AccountButton } from './page-objects/components/account-button';
import { LoginPage } from './page-objects/login';

test.describe(`Testing the internal sign in process with saml enabled`, () => {
    const DELEGATE_NAME = `a`;
    const DEFAULT_MEETING_ID = 1;

    let username = `Mississipi`;
    let secondAccountId: number;
    let meetingId: number;
    let committeeId: number;

    test.beforeAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);

        username = username + Date.now().toString();
        secondAccountId = (await createAccount(context, username)).id;

        const {
            id: _meetingId,
            committeeId: _committeeId,
            name: _meetingName
        } = await createMeeting(context, `MeetingLoginTest`, [secondAccountId]);
        meetingId = _meetingId;
        committeeId = _committeeId;

        await updateOrganization(context, { saml_enabled: true });

        await logout(context);
    });

    test.afterAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        await deleteMeetings(context, meetingId);
        await deleteAccounts(context, secondAccountId);
        await deleteCommittees(context, committeeId);
        await logout(context);
    });

    test(`signs in as superadmin`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await expect(page).toHaveURL(`/login`);
        await loginPage.expandInternalLogin();
        await loginPage.signIn(`admin`, `admin`);
        await expect(page).not.toHaveURL(`/login`);
    });

    test(`signs in as meeting admin`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await expect(page).toHaveURL(`/login`);
        await loginPage.expandInternalLogin();
        await loginPage.signIn(username, username);
        await expect(page).not.toHaveURL(`/login`);
        await expect(page).toHaveURL(`/${meetingId}`);
    });

    test(`signs in as delegate`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await expect(page).toHaveURL(`/login`);
        await loginPage.expandInternalLogin();
        await loginPage.signIn(DELEGATE_NAME, DELEGATE_NAME);
        await expect(page).not.toHaveURL(`/login`);
        await expect(page).toHaveURL(`/${DEFAULT_MEETING_ID}`);
    });
});

test.describe(`Testing the sign in and out process`, () => {
    const DELEGATE_NAME = `a`;
    const DEFAULT_MEETING_ID = 1;

    let username = `Mississipi`;
    let secondAccountId: number;
    let meetingId: number;
    let committeeId: number;

    test.beforeAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);

        username = username + Date.now().toString();
        secondAccountId = (await createAccount(context, username)).id;

        const {
            id: _meetingId,
            committeeId: _committeeId,
            name: _meetingName
        } = await createMeeting(context, `MeetingLoginTest`, [secondAccountId]);
        meetingId = _meetingId;
        committeeId = _committeeId;

        await updateOrganization(context, { saml_enabled: false });

        await logout(context);
    });

    test.afterAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        await deleteMeetings(context, meetingId);
        await deleteAccounts(context, secondAccountId);
        await deleteCommittees(context, committeeId);
        await logout(context);
    });

    test(`signs in as superadmin`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await expect(page).toHaveURL(`/login`);
        await loginPage.signIn(`admin`, `admin`);
        await expect(page).not.toHaveURL(`/login`);
    });

    test(`signs in as meeting admin`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await expect(page).toHaveURL(`/login`);
        await loginPage.signIn(username, username);
        await expect(page).not.toHaveURL(`/login`);
        await expect(page).toHaveURL(`/${meetingId}`);
    });

    test(`signs in as delegate`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await expect(page).toHaveURL(`/login`);
        await loginPage.signIn(DELEGATE_NAME, DELEGATE_NAME);
        await expect(page).not.toHaveURL(`/login`);
        await expect(page).toHaveURL(`/${DEFAULT_MEETING_ID}`);
    });

    test(`logout as admin`, async ({ page, context }) => {
        await login(context);
        await page.goto(`/`);
        await expect(page).not.toHaveURL(`/login`);
        await new AccountButton(page).logout();
        await expect(page).toHaveURL(`/login`);
    });

    test(`logout from meeting as delegate`, async ({ page, context }) => {
        await login(context, DELEGATE_NAME);
        await page.goto(`/${DEFAULT_MEETING_ID}`);
        await expect(page).not.toHaveURL(`/login`);
        await new AccountButton(page).logout();
        await expect(page).toHaveURL(`/login`);
    });

    test(`sign in after logout`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        const accountButton = new AccountButton(page);
        const loginDelegate = async () => {
            await loginPage.goto();
            await expect(page).toHaveURL(`/login`);
            await loginPage.signIn(DELEGATE_NAME, DELEGATE_NAME);
        };
        await loginDelegate();
        await expect(page).not.toHaveURL(`/login`);
        await expect(page).not.toHaveURL(`/${DEFAULT_MEETING_ID}/login`);
        await expect(page).toHaveURL(`/${DEFAULT_MEETING_ID}`);

        await accountButton.logout();
        await expect(page).toHaveURL(`/login`);

        await loginDelegate();
        await expect(page).not.toHaveURL(`/login`);
        await expect(page).not.toHaveURL(`/${DEFAULT_MEETING_ID}/login`);
        await expect(page).toHaveURL(`/${DEFAULT_MEETING_ID}`);
    });

    test(`open login after logout via api`, async ({ page, context }) => {
        await login(context);
        await page.goto(`/`);
        await expect(page).not.toHaveURL(`/login`);
        await logout(context);
        await expect(page).toHaveURL(`/login`);
    });
});

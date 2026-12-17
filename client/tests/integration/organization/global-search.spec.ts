import { expect, test } from '@playwright/test';

import { login, logout } from '../helpers/auth';
import { createAccount, createMeeting, deleteAccounts, deleteCommittees, deleteMeetings } from '../helpers/request';
import { GlobalSearch } from '../page-objects/components/global-search';

test.describe('Testing global search', () => {
    let username = 'GlobalSearchTestUser';
    let meeting: { id: number; committeeId: number; name: string };
    let account: { id: number; name: string };

    test.beforeAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        username = username + Date.now().toString();
        account = await createAccount(context, username);
        meeting = await createMeeting(context, `Demo Meeting${Date.now().toString()}`, [account.id]);
        await logout(context);
    });

    test.afterAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        await deleteMeetings(context, meeting.id);
        await deleteCommittees(context, meeting.committeeId);
        await deleteAccounts(context, account.id);
        await logout(context);
    });

    test('search for demo meeting', async ({ context, page }) => {
        await login(context);
        const globalSearch = new GlobalSearch(page);
        await page.goto('/');
        await globalSearch.open();
        await globalSearch.searchInput.fill('Demo');
        await page.getByRole(`radio`, { name: `Meeting title` }).click();
        await globalSearch.searchInput.press(`Enter`);
        await expect(globalSearch.results).toContainText('Demo Meeting');
        await logout(context);
    });

    test('search for blup meeting and find nothing', async ({ context, page }) => {
        await login(context);
        const globalSearch = new GlobalSearch(page);
        await page.goto('/');
        await globalSearch.open();
        await globalSearch.searchInput.fill('blup');
        await page.getByRole(`radio`, { name: `Meeting title` }).click();
        await globalSearch.searchInput.press(`Enter`);
        await expect(globalSearch.noResults).toContainText('No results found');
        await logout(context);
    });
});

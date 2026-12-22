import { readFileSync } from 'fs';

import { expect, test } from '@playwright/test';

import { login, logout } from '../helpers/auth';
import {
    createAccount,
    createMeeting,
    deleteAccounts,
    deleteCommittees,
    deleteMeetings,
    os4request
} from '../helpers/request';
import { HeadBar } from '../page-objects/components/head-bar';
import { ListComponent } from '../page-objects/components/list-component';

test.describe(`meeting mediafile tests`, () => {
    // The tests share the directory and file created in the first test.
    test.describe.configure({ mode: `serial` });

    let username = `MediafileTestUser`;
    let meeting: { id: number; committeeId: number; name: string };
    let account: { id: number; name: string };
    let directoryId: number;
    let fileContent: string;
    const createdMediafileIds: number[] = [];

    test.beforeAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        username = username + Date.now().toString();
        account = await createAccount(context, username);
        meeting = await createMeeting(context, `MediafileTestMeeting${Date.now().toString()}`, [account.id]);
        await logout(context);
    });

    test.afterAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        // Delete in reverse creation order so files are removed before their directories.
        for (const id of [...createdMediafileIds].reverse()) {
            await os4request(context, `mediafile.delete`, { id });
        }
        await deleteMeetings(context, meeting.id);
        await deleteCommittees(context, meeting.committeeId);
        await deleteAccounts(context, account.id);
        await logout(context);
    });

    test(`create a directory and upload a file into it through the UI`, async ({ context, page }) => {
        await login(context, username);
        fileContent = `Integration test file content ${Date.now().toString()}`;

        await page.goto(`/${meeting.id}/mediafiles`);

        // Create a new directory with the "New folder" dialog.
        await page
            .locator(`.sticky-toolbar button`, { has: page.locator(`mat-icon`, { hasText: `create_new_folder` }) })
            .click();
        const dialog = page.getByRole(`dialog`);
        await expect(dialog).toContainText(`New directory`);
        await dialog.locator(`input[formcontrolname="title"]`).fill(`Integration test directory`);
        await dialog.getByRole(`button`, { name: `Save` }).click();
        await expect(dialog).toBeHidden();

        // The new directory shows up in the list and can be opened by clicking it.
        const directoryLink = page
            .locator(`a[aria-label="Navigate to the folder 'Integration test directory'"]`)
            .first();
        await expect(directoryLink).toBeVisible();
        await directoryLink.click();
        await expect(page).toHaveURL(new RegExp(`/${meeting.id}/mediafiles/\\d+$`));
        directoryId = Number(page.url().split(`/`).pop());
        createdMediafileIds.push(directoryId);

        // Upload a file into the directory via the "New file" main button.
        await new HeadBar(page).mainButton(`New file`).click();
        await expect(page).toHaveURL(new RegExp(`/${meeting.id}/mediafiles/upload/${directoryId}$`));
        await page.setInputFiles(`input[type="file"]`, {
            name: `integration-test.txt`,
            mimeType: `text/plain`,
            buffer: Buffer.from(fileContent)
        });
        await page.getByRole(`button`, { name: `Upload`, exact: true }).click();

        // After a successful upload the app returns to the directory,
        // where the new file must show up via the autoupdate stream.
        await expect(page).toHaveURL(new RegExp(`/${meeting.id}/mediafiles/${directoryId}$`));
        const fileRow = new ListComponent(page).getRowByText(`integration-test.txt`);
        await expect(fileRow).toBeVisible();

        // Record the new file id from its download link for cleanup.
        const downloadUrl = await fileRow.locator(`a.detail-link`).first().getAttribute(`href`);
        expect(downloadUrl).toMatch(/^\/system\/media\/get\/\d+$/);
        createdMediafileIds.push(Number(downloadUrl?.split(`/`).pop()));
        await logout(context);
    });

    test(`download the uploaded file through the file list`, async ({ context, page }) => {
        await login(context, username);
        await page.goto(`/${meeting.id}/mediafiles/${directoryId}`);
        const fileRow = new ListComponent(page).getRowByText(`integration-test.txt`);
        await expect(fileRow).toBeVisible();

        // The download link must be handled as a browser download by the client.
        const [download] = await Promise.all([
            context.waitForEvent(`download`),
            fileRow.locator(`a.detail-link[aria-label^="Download the file"]`).first().click()
        ]);
        expect(download.suggestedFilename()).toBe(`integration-test.txt`);
        const downloadPath = await download.path();
        expect(readFileSync(downloadPath!, `utf8`)).toBe(fileContent);

        // The target=_blank link may leave an extra tab behind; close it.
        for (const extraPage of context.pages().slice(1)) {
            await extraPage.close().catch(() => {});
        }
        await logout(context);
    });
});

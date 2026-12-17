import { BrowserContext, expect, test } from '@playwright/test';

import { login, logout } from '../helpers/auth';
import {
    createAccount,
    createMeeting,
    deleteAccounts,
    deleteCommittees,
    deleteMeetings,
    os4request
} from '../helpers/request';
import { ListComponent } from '../page-objects/components/list-component';

/**
 * The mediafile actions only return the new ids, so the created objects
 * must be fetched from the datastore to check their fields.
 */
async function getMediafiles(context: BrowserContext, ids: number[]): Promise<Record<number, Record<string, any>>> {
    const response = await context.request.post(`/system/autoupdate?single=1`, {
        data: [
            {
                collection: `mediafile`,
                fields: { title: null, is_directory: null, parent_id: null, filesize: null, filename: null },
                ids
            }
        ]
    });
    expect(response.ok()).toBeTruthy();
    const body = (await response.json()) as Record<string, any>;
    const mediafiles: Record<number, Record<string, any>> = {};
    for (const [key, value] of Object.entries(body)) {
        const parts = key.split(`/`);
        const id = Number(parts[1]);
        mediafiles[id] = mediafiles[id] || {};
        mediafiles[id][parts.slice(2).join(`/`)] = value;
    }
    return mediafiles;
}

test.describe(`meeting mediafile tests`, () => {
    let username = `MediafileTestUser`;
    let meeting: { id: number; committeeId: number; name: string };
    let account: { id: number; name: string };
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

    test(`upload a file via the upload page and download it from the media service`, async ({ context, page }) => {
        await login(context, username);
        const content = `Integration test file content ${Date.now().toString()}`;

        await page.goto(`/${meeting.id}/mediafiles/upload`);
        await page.setInputFiles(`input[type="file"]`, {
            name: `integration-test.txt`,
            mimeType: `text/plain`,
            buffer: Buffer.from(content)
        });
        await page.getByRole(`button`, { name: `Upload` }).click();

        // After a successful upload the app navigates back to the files page,
        // where the new file must show up via the autoupdate stream.
        await expect(page).toHaveURL(new RegExp(`/${meeting.id}/mediafiles$`));
        const fileList = new ListComponent(page);
        const row = fileList.getRowByText(`integration-test.txt`);
        await expect(row).toBeVisible();

        // File rows link to the media service download URL.
        const downloadUrl = await row.locator(`a.detail-link`).first().getAttribute(`href`);
        expect(downloadUrl).toMatch(/^\/system\/media\/get\/\d+$/);
        createdMediafileIds.push(Number(downloadUrl?.split(`/`).pop()));

        // The media service must deliver the uploaded file unchanged.
        const download = await context.request.get(downloadUrl!);
        expect(download.ok()).toBeTruthy();
        expect(await download.text()).toBe(content);
        await logout(context);
    });

    test(`upload a file into a new directory via the API`, async ({ context }) => {
        await login(context, username);
        const content = `Directory test file content ${Date.now().toString()}`;

        const directory = await os4request(context, `mediafile.create_directory`, {
            owner_id: `meeting/${meeting.id}`,
            title: `Integration test directory`,
            access_group_ids: []
        });
        createdMediafileIds.push(directory.id);

        const mediafile = await os4request(context, `mediafile.upload`, {
            owner_id: `meeting/${meeting.id}`,
            title: `integration-test-directory.txt`,
            filename: `integration-test-directory.txt`,
            file: Buffer.from(content).toString(`base64`),
            parent_id: directory.id,
            access_group_ids: []
        });
        createdMediafileIds.push(mediafile.id);

        const mediafiles = await getMediafiles(context, [directory.id, mediafile.id]);
        expect(mediafiles[directory.id].is_directory).toBe(true);
        // Fields with their default value are omitted by the autoupdate endpoint.
        expect(mediafiles[mediafile.id].is_directory).toBeFalsy();
        expect(mediafiles[mediafile.id].parent_id).toBe(directory.id);
        expect(mediafiles[mediafile.id].filesize).toBe(Buffer.byteLength(content));

        const download = await context.request.get(`/system/media/get/${mediafile.id}`);
        expect(download.ok()).toBeTruthy();
        expect(await download.text()).toBe(content);
        await logout(context);
    });
});

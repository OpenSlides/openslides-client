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

/**
 * Short names of the test users, used in the C4 dialogs and the
 * edit indicator snack bars.
 */
const NAME_A = `Alice Anderson`;
const NAME_B = `Bob Brooks`;

test.describe(`ICC integration tests`, () => {
    let meeting: { id: number; committeeId: number; name: string };
    let motion: { id: number; sequential_number: number };
    let userA: { id: number; name: string };
    let userB: { id: number; name: string };

    test.beforeAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        userA = await createAccount(context, `ICCTestUserA${Date.now().toString()}`, {
            first_name: `Alice`,
            last_name: `Anderson`
        });
        userB = await createAccount(context, `ICCTestUserB${Date.now().toString()}`, {
            first_name: `Bob`,
            last_name: `Brooks`
        });
        meeting = await createMeeting(context, `ICCTestMeeting${Date.now().toString()}`, [userA.id, userB.id]);
        motion = await os4request(context, `motion.create`, {
            meeting_id: meeting.id,
            title: `ICCTestMotion`,
            text: `<p>ICCTestMotionText</p>`,
            category_id: null,
            attachment_mediafile_ids: [],
            reason: ``,
            supporter_meeting_user_ids: [],
            agenda_create: false,
            agenda_type: `internal`
        });
        await logout(context);
    });

    test.afterAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        await deleteMeetings(context, meeting.id);
        await deleteCommittees(context, meeting.committeeId);
        await deleteAccounts(context, userA.id, userB.id);
        await logout(context);
    });

    test(`play Connect 4 between two clients`, async ({ browser, context, page }) => {
        test.setTimeout(60 * 1000);
        const contextB = await browser.newContext();
        const pageB = await contextB.newPage();
        try {
            await login(context, userA.name);
            await login(contextB, userB.name);
            await page.goto(`/${meeting.id}/home`);
            await pageB.goto(`/${meeting.id}/home`);

            // Open the easter egg on both clients: five clicks on the copyright
            // sign within 200 ms, dispatched synchronously to keep the counter.
            for (const currentPage of [page, pageB]) {
                await currentPage.locator(`os-copyright-sign span`).evaluate(span => {
                    for (let i = 0; i < 5; i++) {
                        span.dispatchEvent(new MouseEvent(`click`, { bubbles: true, cancelable: true }));
                    }
                });
            }

            // The platform dialog opens with Connect 4 preselected.
            const searchButtonA = page.getByRole(`button`, { name: `Search player` });
            const searchButtonB = pageB.getByRole(`button`, { name: `Search player` });
            await expect(searchButtonA).toBeVisible();
            await expect(searchButtonB).toBeVisible();

            // Start the player search on both clients at the same time.
            await Promise.all([searchButtonA.click(), searchButtonB.click()]);

            // One client becomes the first mover, the other one waits for its move.
            const captionA = page.locator(`os-c4-dialog h2`);
            const captionB = pageB.locator(`os-c4-dialog h2`);
            const turnPattern = /It's your turn!|It's your opponent's turn/;
            await expect(captionA, `game must start on client A`).toHaveText(turnPattern, { timeout: 25000 });
            await expect(captionB, `game must start on client B`).toHaveText(turnPattern, { timeout: 25000 });
            const aStarts = (await captionA.textContent())!.trim() === `It's your turn!`;
            expect((await captionB.textContent())!.trim() === `It's your turn!`).toBe(!aStarts);

            // Both dialogs show the players by their short names.
            await expect(page.locator(`os-c4-dialog`)).toContainText(aStarts ? NAME_B : NAME_A);
            await expect(pageB.locator(`os-c4-dialog`)).toContainText(aStarts ? NAME_A : NAME_B);

            // The first mover drops a coin into column 4. The first coin of a
            // column lands in the bottom row, which is the last table row.
            const mover = aStarts ? page : pageB;
            const firstCoinA = page.locator(`#c4 tr`).last().locator(`td`).nth(3).locator(`div`);
            const firstCoinB = pageB.locator(`#c4 tr`).last().locator(`td`).nth(3).locator(`div`);
            await mover.locator(`#c4 tr`).last().locator(`td`).nth(3).locator(`div`).click();

            // The coin shows up on both boards and the turn is handed over.
            await expect(firstCoinA).toHaveClass(aStarts ? /coin thisPlayer/ : /coin opponent/);
            await expect(firstCoinB).toHaveClass(aStarts ? /coin opponent/ : /coin thisPlayer/);
            await expect(aStarts ? captionA : captionB).toHaveText(`It's your opponent's turn`);
            await expect(aStarts ? captionB : captionA).toHaveText(`It's your turn!`);
        } finally {
            await contextB.close();
        }
    });

    test(`warn about other users editing the same motion`, async ({ browser, context, page }) => {
        test.setTimeout(60 * 1000);
        const contextB = await browser.newContext();
        const pageB = await contextB.newPage();
        try {
            await login(context, userA.name);
            await login(contextB, userB.name);

            // Both users open the motion and enter the edit form via its menu.
            // The motion routes are based on the sequential number, not the id.
            for (const currentPage of [page, pageB]) {
                await currentPage.goto(`/${meeting.id}/motions/${motion.sequential_number}`);
                await currentPage
                    .locator(`.sticky-toolbar button`)
                    .filter({ has: currentPage.locator(`mat-icon`, { hasText: `more_vert` }) })
                    .click();
                await currentPage.getByRole(`menuitem`, { name: `Edit`, exact: true }).click();
            }
            const editUrl = new RegExp(`/${meeting.id}/motions/${motion.sequential_number}/edit$`);
            await expect(page).toHaveURL(editUrl);
            await expect(pageB).toHaveURL(editUrl);

            // Both clients get a warning snackbar with the other user's name.
            const warningText = `Following users are currently editing this motion:`;
            const warningA = page.locator(`mat-snack-bar-container`, { hasText: warningText });
            const warningB = pageB.locator(`mat-snack-bar-container`, { hasText: warningText });
            await expect(warningA).toBeVisible();
            await expect(warningA).toContainText(NAME_B);
            await expect(warningB).toBeVisible();
            await expect(warningB).toContainText(NAME_A);

            // Closing the edit view on one client broadcasts the leave message,
            // so the warning on the other client disappears.
            await new HeadBar(page).closeButton.click();
            await expect(page).toHaveURL(new RegExp(`/${meeting.id}/motions/${motion.sequential_number}$`));
            await expect(warningB).toBeHidden();
            await expect(warningA).toBeHidden();
        } finally {
            await contextB.close();
        }
    });
});

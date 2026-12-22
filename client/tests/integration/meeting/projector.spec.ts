import { BrowserContext, test, expect } from '@playwright/test';
import { login, logout } from '../helpers/auth';
import {
    createAccount,
    createMeeting,
    deleteAccounts,
    deleteCommittees,
    deleteMeetings,
    os4request
} from '../helpers/request';
import { FullscreenProjectorPage } from '../page-objects/meeting/projector/fullscreen';

test.describe('projector tests', () => {
    let username = `ProjectorTestUser`;
    let meeting: { id: number; committeeId: number; name: string };
    let account: { id: number; name: string };

    test.beforeAll(async ({ browser }) => {
        const context = await browser.newContext();
        await login(context);
        username = username + Date.now().toString();
        account = await createAccount(context, username);
        meeting = await createMeeting(context, `ProjectorTestMeeting${Date.now().toString()}`, [account.id]);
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

    async function createProjector(
        context: BrowserContext,
        name: string
    ): Promise<{ id: number; sequential_number: number }> {
        return await os4request(context, 'projector.create', {
            name,
            meeting_id: meeting.id
        });
    }

    async function projectTopic(context: BrowserContext, projectorId: number, title: string) {
        const topic = await os4request(context, 'topic.create', {
            meeting_id: meeting.id,
            title,
            agenda_type: 'common',
            text: 'Projector test topic text',
            agenda_parent_id: null
        });
        await os4request(context, 'projector.project', {
            ids: [projectorId],
            content_object_id: `topic/${topic.id}`,
            meeting_id: meeting.id
        });
        return topic;
    }

    test('projector has content', async ({ context, page }) => {
        await login(context, username);
        const projector = await createProjector(context, `TestProjector${Date.now().toString()}`);
        const title = `ProjectedTopic${Date.now().toString()}`;
        await projectTopic(context, projector.id, title);

        const projectorPage = new FullscreenProjectorPage(page);
        await projectorPage.goto(meeting.id, projector.sequential_number);

        // The header is rendered by the projector service and proves that the
        // projector is connected and received its content.
        await expect(projectorPage.eventName).toHaveText(meeting.name);
        // The topic projected before loading the page must be part of the
        // projector's initial content.
        await expect(projectorPage.slides).toContainText(title);
        await logout(context);
    });

    test('projector content updates on projection update', async ({ context, page }) => {
        await login(context, username);
        const projector = await createProjector(context, `LiveUpdateProjector${Date.now().toString()}`);

        const projectorPage = new FullscreenProjectorPage(page);
        await projectorPage.goto(meeting.id, projector.sequential_number);

        // Wait until the projector is connected and its initial content
        // arrived, so the update is guaranteed to be sent while connected.
        await expect(projectorPage.eventName).toHaveText(meeting.name);
        await expect(projectorPage.slides).toHaveCount(0);

        // Send a projection update while the projector page is open.
        const title = `LiveProjectedTopic${Date.now().toString()}`;
        await projectTopic(context, projector.id, title);

        // The slide must appear without reloading the page.
        await expect(projectorPage.slides).toContainText(title, { timeout: 10000 });
        await logout(context);
    });
});

import { Locator, Page } from '@playwright/test';

/**
 * The fullscreen view of a single projector.
 * The projector slides are rendered by the projector service inside an open
 * shadow root, which Playwright's CSS selectors can reach.
 */
export class FullscreenProjectorPage {
    private readonly page: Page;
    public readonly eventName: Locator;
    public readonly slideContainer: Locator;
    public readonly slides: Locator;

    public constructor(page: Page) {
        this.page = page;
        this.eventName = page.locator(`.event-name`);
        this.slideContainer = page.locator(`#slides`);
        this.slides = page.locator(`#slides .slide`);
    }

    public async goto(meetingId: number, projectorSequentialNumber: number) {
        await this.page.goto(`/${meetingId}/projectors/${projectorSequentialNumber}`);
    }
}

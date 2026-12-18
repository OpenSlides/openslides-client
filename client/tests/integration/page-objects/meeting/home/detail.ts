import { Locator, Page } from '@playwright/test';
import { HeadBar } from '../../components/head-bar';

export class MeetingHomePage {
    private readonly page: Page;
    public readonly frontPageTitle: Locator;
    public readonly welcomeText: Locator;
    public readonly editButton: Locator;

    public constructor(page: Page) {
        this.page = page;
        this.frontPageTitle = page.locator(`mat-sidenav-content`).locator(`#start-page-content > h1`);
        this.welcomeText = page.locator(`mat-sidenav-content`).locator(`#start-page-content > div`);
        this.editButton = new HeadBar(page).mainButton(`Edit`);
    }

    async goto(meetingId: number) {
        await this.page.goto(`/${meetingId}`);
    }

    async edit() {
        await this.editButton.click();
    }
}

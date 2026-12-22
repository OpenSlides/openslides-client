import { TestBed } from '@angular/core/testing';
import type { ViewMeetingMediafile } from '@app/site/pages/meetings/pages/mediafiles/view-models/view-meeting-mediafile';
import { TranslateService } from '@ngx-translate/core';

import { MeetingMediafileRepositoryService } from './meeting-mediafile-repository.service';

describe(`MeetingMediafileRepositoryService`, () => {
    let repo: MeetingMediafileRepositoryService;

    // Seed the store and the mediafile lookup the way changedModels would,
    // without running the full model pipeline.
    const addMeetingMediafile = (id: number, mediafileId: number, meetingId: number): void => {
        const viewModel = { id, mediafile_id: mediafileId, meeting_id: meetingId } as ViewMeetingMediafile;
        (repo as any).viewModelStore[id] = viewModel;
        (repo as any).onCreateViewModel(viewModel);
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                MeetingMediafileRepositoryService,
                { provide: TranslateService, useValue: { getCurrentLang: () => `en` } }
            ]
        });
        repo = TestBed.inject(MeetingMediafileRepositoryService);
    });

    it(`removes only the deleted file from the mediafile lookup`, () => {
        // Meeting 1, the logos folder is mediafile 1, an uploaded file is
        // mediafile 2. Deleting the uploaded file must not touch the
        // lookup entry of the logos folder (see #6768).
        addMeetingMediafile(10, 1, 1);
        addMeetingMediafile(11, 2, 1);

        repo.deleteModels([11]);

        expect(repo.getIdByMediafile(1, 1)).toBe(10);
        expect(repo.getIdByMediafile(1, 2)).toBeUndefined();
    });

    it(`does not throw when deleting an unknown meeting mediafile`, () => {
        addMeetingMediafile(10, 1, 1);

        expect(() => repo.deleteModels([999])).not.toThrow();
        expect(repo.getIdByMediafile(1, 1)).toBe(10);
    });

    it(`does not throw when the meeting is not in the mediafile lookup`, () => {
        addMeetingMediafile(10, 1, 1);
        // In the store, but its meeting was never loaded into the lookup.
        (repo as any).viewModelStore[11] = { id: 11, mediafile_id: 2, meeting_id: 2 } as ViewMeetingMediafile;

        expect(() => repo.deleteModels([11])).not.toThrow();
        expect(repo.getIdByMediafile(1, 1)).toBe(10);
    });

    it(`removes every deleted file when deleting multiple models at once`, () => {
        addMeetingMediafile(10, 1, 1);
        addMeetingMediafile(11, 2, 1);
        addMeetingMediafile(12, 3, 1);

        repo.deleteModels([11, 12]);

        expect(repo.getIdByMediafile(1, 1)).toBe(10);
        expect(repo.getIdByMediafile(1, 2)).toBeUndefined();
        expect(repo.getIdByMediafile(1, 3)).toBeUndefined();
    });

    it(`does not touch the same mediafile in another meeting`, () => {
        addMeetingMediafile(10, 1, 1);
        addMeetingMediafile(20, 1, 2);

        repo.deleteModels([20]);

        expect(repo.getIdByMediafile(1, 1)).toBe(10);
        expect(repo.getIdByMediafile(2, 1)).toBeUndefined();
    });
});

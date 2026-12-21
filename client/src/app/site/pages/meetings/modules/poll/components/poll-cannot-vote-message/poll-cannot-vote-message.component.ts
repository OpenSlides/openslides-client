import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ViewPoll } from '@app/site/pages/meetings/pages/polls/view-models';
import { TranslatePipe } from '@ngx-translate/core';

import { BaseMeetingComponent } from '../../../../base/base-meeting.component';
import { ViewUser } from '../../../../view-models/view-user';
import { VotingProhibition, VotingService } from '../../services/voting.service/voting.service';

@Component({
    selector: `os-poll-cannot-vote-message`,
    templateUrl: `./poll-cannot-vote-message.component.html`,
    styleUrls: [`./poll-cannot-vote-message.component.scss`],
    imports: [TranslatePipe, MatIconModule, MatProgressSpinnerModule],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PollCannotVoteMessageComponent extends BaseMeetingComponent {
    public poll = input.required<ViewPoll>();
    public user = input.required<ViewUser>();

    public reason = input<VotingProhibition>();

    public isDeliveringVote = input(false);

    public hasAlreadyVoted = computed(() => {
        return this.hasVoted.hasValue() && this.hasVoted.value();
    });

    private votingService = inject(VotingService);

    public hasVoted = rxResource({
        params: () => ({ poll: this.poll(), user: this.user() }),
        stream: ({ params }) => this.votingService.hasVotedObservable(params.poll, params.user.getMeetingUser())
    });

    public getVotingErrorFromName(errorName: VotingProhibition): string {
        return this.votingService.getVotingProhibitionReasonVerboseFromName(errorName) || ``;
    }
}

import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Permission } from '@app/domain/definitions/permission';
import { viewModelListEqual } from '@app/infrastructure/utils';
import { ViewPoll } from '@app/site/pages/meetings/pages/polls/view-models';
import { AutoupdateService, ModelSubscription } from '@app/site/services/autoupdate';
import { ModelRequestBuilderService } from '@app/site/services/model-request-builder';
import { OperatorService } from '@app/site/services/operator.service';
import { UserControllerService } from '@app/site/services/user-controller.service';
import { BaseUiComponent } from '@app/ui/base/base-ui-component';
import { TranslatePipe } from '@ngx-translate/core';
import { distinctUntilChanged, map } from 'rxjs';

import { getParticipantVoteInfoSubscriptionConfig } from '../../../../pages/participants/participants.subscription';
import { ActiveMeetingService } from '../../../../services/active-meeting.service';

@Component({
    selector: `os-poll-progress`,
    templateUrl: `./poll-progress.component.html`,
    styleUrls: [`./poll-progress.component.scss`],
    imports: [MatProgressBarModule, TranslatePipe],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PollProgressComponent extends BaseUiComponent implements OnDestroy {
    public poll = input.required<ViewPoll>();

    public votescast = computed(() => {
        return (this.poll().ballot_user_ids ?? []).length;
    });

    public canSeeProgressBar = signal(false);
    public entitledGroupIds = signal([]);

    public valueInPercent = computed(() => {
        const max = this.max();
        return max > 0 ? (this.votescast() / max) * 100 : 0;
    });

    private autoupdate = inject(AutoupdateService);
    private userRepo = inject(UserControllerService);
    private operator = inject(OperatorService);
    private activeMeeting = inject(ActiveMeetingService);
    private modelRequestBuilder = inject(ModelRequestBuilderService);

    public maxResource = rxResource({
        params: () => ({ entitledGroupIds: this.entitledGroupIds() }),

        stream: ({ params }) =>
            this.userRepo.getViewModelListObservable().pipe(
                distinctUntilChanged(viewModelListEqual),
                map(users => {
                    /**
                     * Filter the users who would be able to vote:
                     * They are present and don't have their vote right delegated
                     * or the have their vote delegated to a user who is present.
                     * They are in one of the voting groups
                     */
                    return users.filter(user => {
                        const countable = user.isVoteCountable;
                        const inVoteGroup = params.entitledGroupIds.intersect(user.group_ids()).length;

                        return countable && inVoteGroup;
                    }).length;
                })
            )
    });

    public max = computed(() => {
        return this.maxResource.hasValue() ? this.maxResource.value() : 0;
    });

    private voteInfoSubscription: ModelSubscription;
    private destroyed = false;

    public constructor() {
        super();

        effect(() => {
            if (this.canSeeProgressBar()) {
                if (this.voteInfoSubscription) {
                    this.voteInfoSubscription.close();
                }

                const subscriptionConfig = getParticipantVoteInfoSubscriptionConfig(this.activeMeeting.meetingId);
                this.modelRequestBuilder.build(subscriptionConfig.modelRequest).then(async modelRequest => {
                    const subscription = await this.autoupdate.subscribe(
                        modelRequest,
                        subscriptionConfig.subscriptionName
                    );
                    if (this.destroyed) {
                        subscription.close();
                    } else {
                        this.voteInfoSubscription = subscription;
                    }
                });
            }
        });

        effect(() => {
            const entitledGroups = this.poll().entitled_group_ids;
            if (JSON.stringify(entitledGroups) !== JSON.stringify(this.entitledGroupIds())) {
                this.entitledGroupIds.set(entitledGroups);
            }
        });

        this.operator.permissionsObservable.pipe(takeUntilDestroyed()).subscribe(() => {
            this.canSeeProgressBar.set(this.operator.hasPerms(Permission.pollCanSeeProgress));
        });
    }

    /**
     * automatically clears subscriptions if the component is destroyed.
     */
    public override ngOnDestroy(): void {
        super.ngOnDestroy();

        this.destroyed = true;

        if (this.voteInfoSubscription) {
            this.voteInfoSubscription.close();
        }
    }
}

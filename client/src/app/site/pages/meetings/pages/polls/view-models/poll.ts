import { DetailNavigable } from '@app/domain/interfaces';
import { Assignment } from '@app/domain/models/assignments/assignment';
import { Motion } from '@app/domain/models/motions';
import { PollContentObject, PollState, PollVisibility } from '@app/domain/models/poll';
import { Poll } from '@app/domain/models/poll/poll';
import { PollConfigApproval } from '@app/domain/models/poll/poll-config-approval';
import { PollConfigSelection } from '@app/domain/models/poll/poll-config-selection';
import { PROJECTIONDEFAULT, ProjectiondefaultValue } from '@app/domain/models/projector/projection-default';
import { Topic } from '@app/domain/models/topics/topic';
import { collectionFromFqid } from '@app/infrastructure/utils/transform-functions';
import { ViewModelRelations } from '@app/site/base/base-view-model';
import { ViewGroup } from '@app/site/pages/meetings/pages/participants';
import { ViewPollBallot, ViewPollOption } from '@app/site/pages/meetings/pages/polls';
import { BaseProjectableViewModel, ProjectionBuildDescriptor } from '@app/site/pages/meetings/view-models';
import { HasMeeting } from '@app/site/pages/meetings/view-models/has-meeting';
import { _ } from '@ngx-translate/core';

import { MeetingSettingsService } from '../../../services/meeting-settings.service';
import { SlideOptions } from '../../../view-models/slide-options';
import { BasePollConfigViewModel } from './base-poll-config-view-model';
import { ViewPollBallotUser } from './poll-ballot-user';
import { ViewPollEntitledUser } from './poll-entitled-user';

export class ViewPoll<C extends PollContentObject = any>
    extends BaseProjectableViewModel<Poll>
    implements DetailNavigable
{
    public get poll(): Poll {
        return this._model;
    }

    public static COLLECTION = Poll.COLLECTION;

    public get isCreated(): boolean {
        return this.state === PollState.Created;
    }

    public get isStarted(): boolean {
        return this.state === PollState.Started;
    }

    public get isFinished(): boolean {
        return this.state === PollState.Finished;
    }

    public get isAnonymized(): boolean {
        return this.anonymized;
    }

    public get canAnonymize(): boolean {
        return !this.isAnonymized && !this.isAnalog && this.isOpen && (this.isFinished || this.isPublished);
    }

    public get isPublished(): boolean {
        return this.state === PollState.Finished && this.published;
    }

    public get isAnalog(): boolean {
        return this.visibility === PollVisibility.Manually;
    }

    public get isNamed(): boolean {
        return this.visibility === PollVisibility.Named;
    }

    public get isOpen(): boolean {
        return this.visibility === PollVisibility.Open;
    }

    public get isAnonymous(): boolean {
        return this.visibility === PollVisibility.Secret;
    }

    public get isEVoting(): boolean {
        return this.isNamed || this.isOpen || this.isAnonymous;
    }

    public get nextState(): PollState | `published` {
        switch (this.state) {
            case PollState.Created:
                return PollState.Started;
            case PollState.Started:
                return PollState.Finished;
            case PollState.Finished:
                return `published`;
        }
    }

    public get isListPoll(): boolean {
        return this.config?.collection === PollConfigApproval.COLLECTION && !!this.options.length;
    }

    public get isAssignmentPoll(): boolean {
        return this.content_object?.collection === Assignment.COLLECTION;
    }

    public get isMotionPoll(): boolean {
        return this.content_object?.collection === Motion.COLLECTION;
    }

    public get isTopicPoll(): boolean {
        return this.content_object?.collection === Topic.COLLECTION;
    }

    public getContentObjectTitle(): string | null {
        return this.content_object?.getTitle() || null;
    }

    public canBeVotedFor(): boolean {
        return this.isStarted;
    }

    public getProjectiondefault(): ProjectiondefaultValue {
        if (!this.content_object_id) {
            return null;
        }

        if (collectionFromFqid(this.content_object_id) === Assignment.COLLECTION) {
            return PROJECTIONDEFAULT.assignmentPoll;
        } else if (collectionFromFqid(this.content_object_id) === Motion.COLLECTION) {
            return PROJECTIONDEFAULT.motionPoll;
        }

        return PROJECTIONDEFAULT.topicPoll;
    }

    public override getDetailStateUrl(): string {
        const co = this.getContentObject();
        if (this.isMotionPoll) {
            return `/${this.meeting_id}/motions/${co.sequential_number}`;
        } else if (this.isAssignmentPoll) {
            return `/${this.meeting_id}/assignments/${co.sequential_number}`;
        } else if (this.isTopicPoll) {
            return `/${this.meeting_id}/agenda/topics/${co.sequential_number}`;
        }

        return ``;
    }

    public get hasVotes(): boolean {
        return !!this.config.parsedResult();
    }

    public getContentObject(): C | undefined {
        return this.content_object;
    }

    public override getProjectionBuildDescriptor(
        _meetingSettingsService?: MeetingSettingsService
    ): ProjectionBuildDescriptor {
        const choices = [
            { value: false, displayName: `Standard` },
            { value: true, displayName: `Single votes` }
        ];

        const configType = this.config_id ? collectionFromFqid(this.config_id) : null;
        const slideOptions: SlideOptions =
            (this.isNamed || this.isOpen) &&
            (configType === PollConfigApproval.COLLECTION ||
                (configType === PollConfigSelection.COLLECTION &&
                    !(this.config as unknown as PollConfigSelection).strike_out))
                ? [
                      {
                          key: `single_votes`,
                          displayName: _(`Which visualization?`),
                          default: !this.anonymized && this.live_voting_enabled,
                          choices
                      }
                  ]
                : [];
        return {
            content_object_id: this.fqid,
            projectionDefault: this.getProjectiondefault(),
            type: `poll`,
            getDialogTitle: this.getTitle,
            slideOptions
        };
    }
}

interface IPollRelations<C extends PollContentObject = any, D extends BasePollConfigViewModel = any> {
    content_object?: C;
    config: D;
    ballots: ViewPollBallot[];
    ballot_users: ViewPollBallotUser[];
    entitled_groups: ViewGroup[];
    entitled_users: ViewPollEntitledUser[];
    options: ViewPollOption[];
}
export interface ViewPoll<C extends PollContentObject = any, D extends BasePollConfigViewModel = any>
    extends HasMeeting, ViewModelRelations<IPollRelations<C, D>>, Poll {}

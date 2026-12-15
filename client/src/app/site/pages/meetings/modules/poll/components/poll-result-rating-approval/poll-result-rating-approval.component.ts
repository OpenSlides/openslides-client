import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { PollRequiredMajority } from '@app/domain/models/poll';
import { RatingApprovalOnehundredPercentBase } from '@app/domain/models/poll/poll-config-rating-approval';
import { TranslatePipe } from '@ngx-translate/core';
import Big from 'big.js';

import { ViewPollConfigRatingApproval } from '../../../../pages/polls/view-models/poll-config-rating-approval';
import { ViewPollOption } from '../../../../pages/polls/view-models/poll-option';
import { RatingApprovalPollResult } from '../../../../pages/polls/view-models/poll-result-rating-approval';
import { PollParseNumberPipe } from '../../pipes/poll-parse-number/poll-parse-number.pipe';
import { PollResultBaseComponent } from '../poll-result-base.component';
import { PollVoteOptionComponent } from '../poll-vote-option/poll-vote-option.component';

type Results = ResultRow[];
interface ResultRow {
    option: ViewPollOption;
    yes: number;
    yes_percent: number | null;
    no: number;
    no_percent: number | null;
    abstain: number;
    abstain_percent: number | null;
    majority: boolean;
}

@Component({
    selector: 'os-poll-result-rating-approval',
    imports: [PollVoteOptionComponent, PollParseNumberPipe, TranslatePipe, NgTemplateOutlet, MatIconModule],
    templateUrl: './poll-result-rating-approval.component.html',
    styleUrl: './poll-result-rating-approval.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PollResultRatingApprovalComponent extends PollResultBaseComponent<
    ViewPollConfigRatingApproval,
    RatingApprovalPollResult
> {
    public onehundredPercentBase = computed<RatingApprovalOnehundredPercentBase>(() => {
        return this.config.value().onehundred_percent_base;
    });

    public resultOptions = computed<Results>(() => {
        const results = this.results();
        if (!results) {
            return [];
        }

        const rows: Results = [];
        for (const option of this.options()) {
            const onehundredBase = this.config.value().getOptionOnehundredPercentBaseNum(option);
            let majority = false;
            if (onehundredBase !== null) {
                if (this.config.value().required_majority === PollRequiredMajority.AbsoluteMajority) {
                    majority = (+results[option.id]?.yes || 0) > onehundredBase / 2;
                } else if (this.config.value().required_majority === PollRequiredMajority.TwoThirdMajority) {
                    majority = (+results[option.id]?.yes || 0) >= (onehundredBase * 2) / 3;
                }
            }
            const row = {
                option,
                yes: +results[option.id]?.yes || 0,
                yes_percent: onehundredBase
                    ? Big(results[option.id]?.yes || 0)
                          .div(onehundredBase)
                          .mul(100)
                          .toNumber()
                    : onehundredBase,
                no: +results[option.id]?.no || 0,
                no_percent: onehundredBase
                    ? Big(results[option.id]?.no || 0)
                          .div(onehundredBase)
                          .mul(100)
                          .toNumber()
                    : onehundredBase,
                abstain: +results[option.id]?.abstain || 0,
                abstain_percent: null,
                majority
            };

            if (this.config.value().onehundred_percent_base !== `yes_no` && +results[option.id]?.abstain >= 0) {
                row.abstain_percent = onehundredBase
                    ? Big(results[option.id]?.abstain || 0)
                          .div(onehundredBase)
                          .mul(100)
                          .toNumber()
                    : onehundredBase;
            }

            rows.push(row);
        }

        return rows;
    });

    public totalVoteSum = computed<number>(() => {
        return this.config.value().totalVotes!;
    });

    public validBallots = computed<number | null>(() => {
        if (this.onehundredPercentBase() === `cast` && !this.invalidBallots()) {
            return null;
        }

        return this.config.value().validBallots;
    });

    public validBallotsPercent = computed<string | null>(() => {
        if (!this.config.value().onehundredPercentBaseNum || this.validBallots() === null) {
            return null;
        }

        return this.formatResultDecimal((this.validBallots() / this.config.value().onehundredPercentBaseNum) * 100);
    });

    public invalidBallots = computed<number | null>(() => {
        return this.config.value().invalidBallots;
    });

    public invalidBallotsPercent = computed<string | null>(() => {
        if (!this.config.value().onehundredPercentBaseNum || this.onehundredPercentBase() !== `cast`) {
            return null;
        }

        return this.formatResultDecimal((this.invalidBallots() / this.config.value().onehundredPercentBaseNum) * 100);
    });

    public castedBallots = computed<number | null>(() => {
        if (this.onehundredPercentBase() !== `cast` && !this.invalidBallots()) {
            return null;
        }

        return this.config.value().parsedResult().total_ballots;
    });

    public entitledUsers = computed<number | null>(() => {
        if (this.config.value().onehundred_percent_base !== `entitled`) {
            return null;
        }

        return this.poll().entitled_user_ids?.length;
    });

    public presentEntitledUsers = computed<number | null>(() => {
        if (this.config.value().onehundred_percent_base !== `entitled_present`) {
            return null;
        }

        return this.poll().entitled_users?.filter(u => u.present).length;
    });

    public globalRequiredMajority = computed<number | null>(() => {
        const baseAmount = this.config.value().onehundredPercentBaseNum;
        if (baseAmount !== null) {
            if (this.config.value().required_majority === PollRequiredMajority.AbsoluteMajority) {
                return Math.ceil(baseAmount / 2 + 1);
            } else if (this.config.value().required_majority === PollRequiredMajority.TwoThirdMajority) {
                return Math.ceil((baseAmount * 2) / 3);
            }
        }

        return null;
    });
}

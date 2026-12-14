import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { PollRequiredMajority, VOTE_MAJORITY } from '@app/domain/models/poll';
import { collectionFromFqid } from '@app/infrastructure/utils/transform-functions';
import {
    MeetingPollSettingCollection,
    MeetingPollSettingsService
} from '@app/site/pages/meetings/services/meeting-poll-settings.service';
import { ThemeService } from '@app/site/services/theme.service';
import { IconContainerComponent } from '@app/ui/modules/icon-container';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import Big from 'big.js';

import { UnknownUserLabel } from '../../../../pages/assignments/modules/assignment-poll/services/assignment-poll.service';
import { ViewPollConfigSelection } from '../../../../pages/polls/view-models/poll-config-selection';
import { ViewPollOption } from '../../../../pages/polls/view-models/poll-option';
import { SelectionPollResult } from '../../../../pages/polls/view-models/poll-result-selection';
import { PollParseNumberPipe } from '../../pipes/poll-parse-number/poll-parse-number.pipe';
import { ChartComponent, ChartData } from '../chart/chart.component';
import { PollResultBaseComponent } from '../poll-result-base.component';
import { PollVoteOptionComponent } from '../poll-vote-option/poll-vote-option.component';

type Results = ResultRow[];
interface ResultRow {
    num?: number;
    key: string;
    votingOption: string;
    color: string;
    resultType: string;
    majority: boolean;
    amount: number;
    percent: number | null;
    option?: ViewPollOption;
}

/**
 * Colors for chart color generation
 * Keys are freely invented and not in sync with html color names
 */
export const pollChartColors = new Map<string, string>([
    [`green1`, `#5fbfa2`],
    [`red1`, `#f94144`],
    [`blue1`, `#317796`],
    [`orange1`, `#d4520c`],
    [`blue2`, `#509191`],
    [`orange2`, `#f9ac4e`],
    [`blue3`, `#6788a2`],
    [`orange3`, `#f8793a`],
    [`blue4`, `#6bbadb`],
    [`yellow1`, `#eca809`]
]);

const PollChartBarThickness = 20;

@Component({
    selector: 'os-poll-result-selection',
    imports: [
        IconContainerComponent,
        PollVoteOptionComponent,
        PollParseNumberPipe,
        ChartComponent,
        TranslatePipe,
        NgTemplateOutlet,
        MatIconModule
    ],
    templateUrl: './poll-result-selection.component.html',
    styleUrl: './poll-result-selection.component.scss'
})
export class PollResultSelectionComponent extends PollResultBaseComponent<
    ViewPollConfigSelection,
    SelectionPollResult
> {
    public shouldShowEntitled = signal<boolean>(false);

    public pollSettingsService = inject(MeetingPollSettingsService);
    public themeService = inject(ThemeService);
    public translate = inject(TranslateService);

    public sortByVotes = computed(() =>
        this.pollSettingsService.signal(
            collectionFromFqid(this.poll().content_object_id) as MeetingPollSettingCollection,
            `sort_result_by_votes`
        )()
    );

    public resultOptions = computed<Results>(() => {
        const results = this.results();

        const showPieChart = this.config.value().display_chart === `pie`;
        const showPercent =
            this.config.value().onehundred_percent_base !== `disabled` &&
            this.config.value().onehundredPercentBaseNum &&
            !this.options().some(o => +results[o.id] === VOTE_MAJORITY);
        const colors = this.generateChartColors(this.options()?.length ?? 0);

        let rows: Results = [];
        for (const i in this.options()) {
            const option = this.options()[i];
            const optionText = option.getOptionTitle()?.title ?? this.translate.instant(UnknownUserLabel);
            const amount = +results[option.id] || 0;
            rows.push({
                key: option.fqid,
                option: option,
                votingOption: optionText,
                color: showPieChart ? colors[i] : null,
                resultType: 'yes',
                amount,
                majority:
                    !this.config.value().strike_out &&
                    this.requiredMajority() !== null &&
                    amount >= this.requiredMajority(),
                percent: showPercent
                    ? Big(results[option.id] || 0)
                          .div(this.config.value().onehundredPercentBaseNum)
                          .mul(100)
                          .toNumber()
                    : null
            });
        }

        if (this.sortByVotes()) {
            rows.sort((a, b) => b.amount - a.amount);
            rows = rows.map((opt, i) => {
                opt.num = i + 1;
                return opt;
            });
        }

        return rows;
    });

    public chartData = computed<ChartData>(() => {
        const results = this.results();
        const colors = this.generateChartColors(this.options()?.length ?? 0);
        return this.poll()
            .options.map((option, i) => {
                const optionText = option.getOptionTitle()?.title ?? this.translate.instant(UnknownUserLabel);
                return {
                    data: [+results[option.id]],
                    label: optionText,
                    backgroundColor: colors[i],
                    hoverBackgroundColor: colors[i],
                    barThickness: PollChartBarThickness,
                    maxBarThickness: PollChartBarThickness,
                    percent: null
                };
            })
            .filter(option => option.data[0]);
    });

    public displayChart = computed<boolean>(() => {
        const chartData = this.chartData();
        if (chartData.some(e => e.data[0] < 0)) {
            return false;
        }

        if (!chartData.some(e => e.data[0] > 0)) {
            return false;
        }

        return this.config.value().display_chart === `pie`;
    });

    public totalVoteSum = computed<number>(() => {
        return this.config.value().totalVotes!;
    });

    public validBallots = computed<number | null>(() => {
        if (this.config.value().onehundred_percent_base === `cast` && !this.invalidBallots()) {
            return null;
        }

        return this.config.value().validBallots;
    });

    public validBallotsPercent = computed<string | null>(() => {
        if (
            !this.config.value().onehundredPercentBaseNum ||
            this.config.value().onehundred_percent_base === 'no_general' ||
            this.config.value().onehundred_percent_base === 'no_nota' ||
            this.config.value().onehundred_percent_base === 'no_empty' ||
            this.config.value().onehundred_percent_base === 'cast' ||
            this.validBallots() === null
        ) {
            return null;
        }

        return this.formatResultDecimal((this.validBallots() / this.config.value().onehundredPercentBaseNum) * 100);
    });

    public invalidBallots = computed<number | null>(() => {
        return this.config.value().invalidBallots;
    });

    public invalidBallotsPercent = computed<string | null>(() => {
        if (!this.config.value().onehundredPercentBaseNum || this.config.value().onehundred_percent_base !== 'cast') {
            return null;
        }

        return this.formatResultDecimal((this.invalidBallots() / this.config.value().onehundredPercentBaseNum) * 100);
    });

    public castedBallots = computed<number | null>(() => {
        if (this.config.value().onehundred_percent_base !== `cast` && !this.invalidBallots()) {
            return null;
        }

        return this.config.value().parsedResult()?.total_ballots || 0;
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

    public requiredMajority = computed<number | null>(() => {
        if (!this.config.value().onehundredPercentBaseNum) {
            return null;
        }

        if (this.config.value().required_majority === PollRequiredMajority.AbsoluteMajority) {
            return Math.ceil(
                this.config.value().onehundredPercentBaseNum / 2 -
                    (this.config.value().onehundredPercentBaseNum % 2) +
                    1
            );
        } else if (this.config.value().required_majority === PollRequiredMajority.TwoThirdMajority) {
            return Math.ceil((this.config.value().onehundredPercentBaseNum * 2) / 3);
        } else if (this.config.value().required_majority === PollRequiredMajority.SimpleMajority) {
            const result = this.config.value().parsedResult();
            return Math.max(
                ...Object.keys({ ...result, 0: 1 })
                    .filter(k => !isNaN(+k) && !isNaN(+result[k]))
                    .map(k => +result[k])
            );
        }

        return null;
    });

    public generalAbstain = computed<number | null>(() => {
        if (!this.poll().allow_empty) {
            return null;
        }

        return +this.config.value().parsedResult()?.empty || 0;
    });

    public generalAbstainPercent = computed<string | null>(() => {
        if (
            !this.config.value().onehundredPercentBaseNum ||
            this.generalAbstain() === null ||
            this.config.value().onehundred_percent_base === 'no_general' ||
            this.config.value().onehundred_percent_base === 'no_empty'
        ) {
            return null;
        }

        return this.formatResultDecimal((this.generalAbstain() / this.config.value().onehundredPercentBaseNum) * 100);
    });

    public nota = computed<number | null>(() => {
        if (!this.config.value().allow_nota) {
            return null;
        }

        return +this.config.value().parsedResult()?.nota || 0;
    });

    public notaPercent = computed<string | null>(() => {
        if (
            !this.config.value().onehundredPercentBaseNum ||
            this.nota() === null ||
            this.config.value().onehundred_percent_base === 'no_general' ||
            this.config.value().onehundred_percent_base === 'no_nota'
        ) {
            return null;
        }

        return this.formatResultDecimal((this.nota() / this.config.value().onehundredPercentBaseNum) * 100);
    });

    private generateChartColors(amount: number): string[] {
        let colors = Array.from(pollChartColors.values());
        while (colors.length < amount) {
            colors = colors.concat(Array.from(pollChartColors.values()));
        }
        while (colors.length > amount) {
            colors.pop();
        }
        return colors;
    }
}

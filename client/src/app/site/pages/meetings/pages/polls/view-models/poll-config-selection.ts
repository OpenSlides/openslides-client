import { PollConfigSelection } from '@app/domain/models/poll/poll-config-selection';
import { isFqid } from '@app/infrastructure/utils/transform-functions';
import { ViewModelRelations } from '@app/site/base/base-view-model';
import Big from 'big.js';

import { HasPoll } from '../view-models/has-polls';
import { ViewPollOption } from '../view-models/poll-option';
import { SelectionPollResult } from '../view-models/poll-result-selection';
import { BasePollConfigViewModel } from './base-poll-config-view-model';

export class ViewPollConfigSelection extends BasePollConfigViewModel<PollConfigSelection, SelectionPollResult> {
    public get poll_config_selection(): PollConfigSelection {
        return this._model;
    }

    public static COLLECTION = PollConfigSelection.COLLECTION;
    public override readonly method: string = `selection`;

    public get invalidBallots(): number | null {
        return this.parsedResult()?.invalid ?? null;
    }

    public get onehundredPercentBaseNum(): number | null {
        if (this.hasSpecialResult()) {
            return null;
        }

        switch (this.onehundred_percent_base) {
            case 'no_general':
                return this.totalVotesWithoutGeneral([`nota`, `empty`]);
            case 'no_nota':
                return this.totalVotesWithoutGeneral([`nota`]);
            case 'no_empty':
                return this.totalVotesWithoutGeneral([`empty`]);
            case 'valid':
                return this.validBallots;
            case 'cast':
                return this.parsedResult().total_ballots;
            case 'entitled':
                return this.parsedResult().entitled_users;
            case 'entitled_present':
                return this.parsedResult().entitled_users_present;
        }

        return null;
    }

    public get totalVotes(): number | null {
        let total = Big(0);
        const result = this.parsedResult();
        if (!result) {
            return null;
        }

        for (const key of Object.keys(result)) {
            if (key === `invalid` || !isNaN(+result[key])) {
                continue;
            }

            total = total.plus(result[key]);
        }

        return total.toNumber();
    }

    private totalVotesWithoutGeneral(skipKeys: string[]): number | null {
        const result = this.parsedResult();
        if (!result) {
            return null;
        }

        if (this.strike_out) {
            if (this.validBallots === null) {
                return null;
            }

            let strikeOutTotal = Big(this.validBallots);
            for (const key of skipKeys) {
                strikeOutTotal = strikeOutTotal.minus(Big(+result[key] || 0));
            }

            return strikeOutTotal.toNumber();
        }

        let total = Big(0);
        for (const key of Object.keys(result)) {
            if (key === `nota` || key === `empty`) {
                if (!skipKeys.includes(key) && !isNaN(+result[key])) {
                    total = total.plus(result[key]);
                }
            } else if ((!isNaN(+key) || isFqid(key) || key.startsWith(`text-`)) && !isNaN(+result[key])) {
                total = total.plus(result[key]);
            }
        }

        return total.toNumber();
    }

    protected getResultFromString(result: string): SelectionPollResult {
        return new SelectionPollResult(this, JSON.parse(result));
    }

    protected hasSpecialResult(): boolean {
        const result = this.parsedResult();
        return this.poll?.options?.some(o => +(result[o.id] || 0) < 0) || false;
    }
}

interface IPollConfigSelectionRelations {
    options: ViewPollOption[];
}
export interface ViewPollConfigSelection
    extends ViewModelRelations<IPollConfigSelectionRelations>, PollConfigSelection, HasPoll {}

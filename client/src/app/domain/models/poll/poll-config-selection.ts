import { HasMeetingId } from '../../interfaces/has-meeting-id';
import { PollRequiredMajority } from '.';
import { BasePollConfigModel } from './base-poll-config';
import { BaseOnehundredPercentBase } from './poll-config-types';

export type SelectionOnehundredPercentBase = BaseOnehundredPercentBase | `no_general` | `no_nota` | `no_empty`;
export type SelectionRequiredMajority = PollRequiredMajority | `simple_majority`;

export class PollConfigSelection extends BasePollConfigModel<PollConfigSelection> {
    public static COLLECTION = `poll_config_selection`;

    public strike_out!: boolean;
    public max_options_amount!: number;
    public min_options_amount!: number;
    public allow_nota!: boolean;
    public display_chart!: string;
    public onehundred_percent_base!: SelectionOnehundredPercentBase;
    public required_majority!: SelectionRequiredMajority;

    public get max_vote_sum(): number {
        return this.max_options_amount;
    }

    public get min_vote_sum(): number {
        return this.min_options_amount;
    }

    public constructor(input?: Partial<PollConfigSelection>) {
        super(PollConfigSelection.COLLECTION, input);
    }

    public static readonly REQUESTABLE_FIELDS: (keyof PollConfigSelection)[] = [
        `id`,
        `poll_id`,
        `max_options_amount`,
        `min_options_amount`,
        `allow_nota`,
        `strike_out`,
        `onehundred_percent_base`,
        `required_majority`,
        `display_chart`
    ];
}

export interface PollConfigSelection extends HasMeetingId {}

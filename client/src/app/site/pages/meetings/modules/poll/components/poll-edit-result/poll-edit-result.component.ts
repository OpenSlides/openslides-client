import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { applyEach, disabled, form, FormField, min, schema } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import {
    ABSTAIN_KEY,
    AnyPollConfig,
    NO_KEY,
    Poll,
    SingleVoteOptionKey,
    VOTE_MAJORITY,
    VOTE_UNDOCUMENTED,
    YES_KEY
} from '@app/domain/models/poll';
import { PollConfigApproval } from '@app/domain/models/poll/poll-config-approval';
import { PollConfigRatingApproval } from '@app/domain/models/poll/poll-config-rating-approval';
import { PollConfigRatingScore } from '@app/domain/models/poll/poll-config-rating-score';
import { PollConfigSelection } from '@app/domain/models/poll/poll-config-selection';
import { _, TranslatePipe } from '@ngx-translate/core';

type PollConfigUnion = PollConfigApproval & PollConfigRatingApproval & PollConfigRatingScore & PollConfigSelection;

interface OptionValue {
    yes: number;
    no: number;
    abstain: number;
}

interface OptionFormEntry {
    value: OptionValue;
    majority: boolean;
    majority_value: SingleVoteOptionKey | null;
}

interface PollEditResultModel {
    options: OptionFormEntry[];
    empty: number;
    nota: number;
    valid: number;
    invalid: number;
    total_ballots: number;
}

@Component({
    selector: 'os-poll-edit-result',
    templateUrl: './poll-edit-result.component.html',
    styleUrl: './poll-edit-result.component.scss',
    imports: [
        MatButtonModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatRadioModule,
        FormField,
        TranslatePipe,
        NgTemplateOutlet
    ]
})
export class PollEditResultComponent {
    public readonly pollData = input.required<Partial<Poll>>();
    public readonly pollConfigData = input.required<Partial<AnyPollConfig>>();
    public readonly options = input.required<{ key: string; title: string }[]>();
    public readonly configType = input.required<string>();

    public readonly pollConfigDataLax = computed(() => this.pollConfigData() as Partial<PollConfigUnion>);

    private readonly model = signal<PollEditResultModel>({
        options: [],
        empty: null,
        nota: null,
        valid: null,
        invalid: null,
        total_ballots: null
    });

    private currentModelBase: string;

    private optionSchema = schema<OptionFormEntry>(option => {
        min(option.value.yes, 0, { message: _(`Value must not be negative.`) });
        min(option.value.no, 0, { message: _(`Value must not be negative.`) });
        min(option.value.abstain, 0, { message: _(`Value must not be negative.`) });

        disabled(option.value.yes, {
            when: ({ valueOf }) => valueOf(option.majority) || valueOf(option.majority_value) === YES_KEY
        });
        disabled(option.value.no, {
            when: ({ valueOf }) => valueOf(option.majority) || valueOf(option.majority_value) === NO_KEY
        });
        disabled(option.value.abstain, {
            when: ({ valueOf }) => valueOf(option.majority) || valueOf(option.majority_value) === ABSTAIN_KEY
        });
    });

    public readonly resultForm = form(this.model, s => {
        applyEach(s.options, this.optionSchema);
        min(s.empty, 0, { message: _(`Value must not be negative.`) });
        min(s.nota, 0, { message: _(`Value must not be negative.`) });
        min(s.valid, 0, { message: _(`Value must not be negative.`) });
        min(s.invalid, 0, { message: _(`Value must not be negative.`) });
        min(s.total_ballots, 0, { message: _(`Value must not be negative.`) });
    });

    public usesMajority = computed(() => {
        return this.resultForm
            .options()
            .value()
            .some(o => o.majority || o.majority_value);
    });

    public showAbstain = computed(() => {
        return this.pollData().allow_empty;
    });

    public showNota = computed(() => {
        return !!this.pollConfigDataLax().allow_nota;
    });

    public constructor() {
        effect(() => {
            const modelBase = JSON.stringify({
                options: this.options()?.map(opt => opt.key),
                configType: this.configType(),
                result: this.pollData().result,
                abstain: this.showAbstain()
            });
            if (this.currentModelBase === modelBase) {
                return;
            } else {
                this.currentModelBase = modelBase;
            }

            const result = this.pollData().result ? JSON.parse(this.pollData().result) : (this.serializeResult() ?? {});
            const builtOptions =
                this.configType() === 'approval'
                    ? [
                          {
                              value: {
                                  yes: this.parseResultAmount(result?.yes),
                                  no: this.parseResultAmount(result?.no),
                                  abstain: this.parseResultAmount(result?.abstain)
                              },
                              majority: null,
                              majority_value: this.getResultOptionMajorityKey(result)
                          }
                      ]
                    : this.options().map(opt => {
                          const rOpt = result[opt.key] ?? {};
                          const majorityValue = this.getResultOptionMajorityKey(rOpt);

                          if (this.configType() === 'rating_approval') {
                              return {
                                  value: {
                                      yes: this.parseResultAmount(rOpt.yes),
                                      no: this.parseResultAmount(rOpt.no),
                                      abstain: this.parseResultAmount(rOpt.abstain)
                                  },
                                  majority: null,
                                  majority_value: majorityValue
                              };
                          }

                          return {
                              value: {
                                  yes: this.parseResultAmount(rOpt),
                                  no: null,
                                  abstain: null
                              },
                              majority: rOpt === VOTE_MAJORITY,
                              majority_value: majorityValue
                          };
                      });

            this.model.set({
                options: builtOptions,
                empty: this.showAbstain() ? (result[`empty`] ?? null) : null,
                nota: result[`nota`] ?? null,
                valid: result[`valid`] ?? null,
                invalid: result[`invalid`] ?? null,
                total_ballots: result[`total_ballots`] ?? null
            });
        });
    }

    public updateTotalBallots(): void {
        const data = this.model();
        if (data.options.some(opt => opt.majority)) {
            return;
        }

        if (data.valid === null && data.invalid === null) {
            return;
        }

        this.resultForm.total_ballots().value.set((data.valid ?? 0) + (data.invalid ?? 0));
    }

    public serializeResult(): Record<string, unknown> {
        const m = untracked(this.model);
        const serializedOptions: Record<string, number | string | Record<string, number | string>> = {};

        if (this.configType() === `approval` || this.configType() === `rating_approval`) {
            this.options().forEach((option, idx) => {
                const formOpt = m.options[idx];
                serializedOptions[option.key] = {
                    yes: formOpt?.value.yes ?? VOTE_UNDOCUMENTED,
                    no: formOpt?.value.no ?? VOTE_UNDOCUMENTED
                };
                if (this.pollConfigDataLax().allow_abstain) {
                    serializedOptions[option.key][`abstain`] = formOpt?.value.abstain ?? VOTE_UNDOCUMENTED;
                }

                if (formOpt?.majority_value) {
                    serializedOptions[option.key][formOpt.majority_value] = VOTE_MAJORITY;
                }
            });
        } else {
            this.options().forEach((option, idx) => {
                if (m.options[idx]?.majority) {
                    serializedOptions[option.key] = VOTE_MAJORITY;
                } else {
                    serializedOptions[option.key] = m.options[idx]?.value.yes ?? VOTE_UNDOCUMENTED;
                }
            });
        }

        return {
            ...(this.configType() === `approval`
                ? (serializedOptions[this.options()[0].key] as Record<string, number | string>)
                : serializedOptions),
            ...(m.valid !== null ? { valid: m.valid } : {}),
            ...(m.invalid !== null ? { invalid: m.invalid } : {}),
            ...(m.total_ballots !== null ? { total_ballots: m.total_ballots } : {}),
            ...(this.showAbstain() && m.empty !== null ? { empty: m.empty } : {}),
            ...(this.showNota() && m.nota !== null ? { nota: m.nota } : {})
        };
    }

    private parseResultAmount(amount: any): number | null {
        if (isNaN(+amount)) {
            return null;
        }

        const parsedAmount = +amount;
        if (parsedAmount === VOTE_UNDOCUMENTED || parsedAmount === VOTE_MAJORITY) {
            return null;
        }

        return amount ?? null;
    }

    private getResultOptionMajorityKey(rOpt: any): SingleVoteOptionKey {
        if (rOpt?.yes === VOTE_MAJORITY) {
            return YES_KEY;
        } else if (rOpt?.no === VOTE_MAJORITY) {
            return NO_KEY;
        } else if (rOpt?.abstain === VOTE_MAJORITY) {
            return ABSTAIN_KEY;
        }

        return null;
    }
}

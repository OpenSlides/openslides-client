import { inject, Injectable } from '@angular/core';
import { ViewPoll } from '@app/site/pages/meetings/pages/polls/view-models';
import { TranslateService } from '@ngx-translate/core';
import { Content } from 'pdfmake/interfaces';

import { ViewAssignment } from '../../../pages/assignments';
import { ViewPollConfigApproval } from '../../../pages/polls/view-models/poll-config-approval';
import { ViewPollConfigRatingApproval } from '../../../pages/polls/view-models/poll-config-rating-approval';
import { ViewPollConfigRatingScore } from '../../../pages/polls/view-models/poll-config-rating-score';
import { ViewPollConfigSelection } from '../../../pages/polls/view-models/poll-config-selection';
import { MeetingPdfExportService } from '../../../services/export/meeting-pdf-export.service';

@Injectable({
    providedIn: `root`
})
export class PollBallotPdfService {
    private translate = inject(TranslateService);
    protected pdfExport = inject(MeetingPdfExportService);

    public downloadBallotPaper(poll: ViewPoll): void {
        const content = [this.getHeader(poll)];

        if (poll.config instanceof ViewPollConfigApproval) {
            content.push(this.approvalBallotForm(poll.config));
        } else if (poll.config instanceof ViewPollConfigSelection) {
            content.push(this.selectionBallotForm(poll.config));
        } else if (poll.config instanceof ViewPollConfigRatingApproval) {
            content.push(this.ratingApprovalBallotForm(poll.config));
        } else if (poll.config instanceof ViewPollConfigRatingScore) {
            content.push(this.ratingScoreBallotForm(poll.config));
        }

        const fileName = `${this.translate.instant(poll.content_object.getVerboseName())} - ${poll.content_object.getTitle()} - ${this.translate.instant(
            `ballot-paper`
        )}`;

        this.downloadWithBallotPaper(content, fileName);
    }

    /**
     * Downloads a pdf with the ballot papet page definitions.
     *
     * @param docDefinition the structure of the PDF document
     * @param filename the name of the file to use
     */
    private downloadWithBallotPaper(docDefinition: Content, filename: string): void {
        const metadata = {
            title: filename
        };

        this.pdfExport.download({ docDefinition, filename, metadata });
    }

    private approvalBallotForm(config: ViewPollConfigApproval): Content {
        const poll = config.poll;
        const options = [
            this.createBallotOption(this.translate.instant(`Yes`)),
            this.createBallotOption(this.translate.instant(`No`))
        ];

        if (config.allow_abstain) {
            options.push(this.createBallotOption(this.translate.instant(`Abstain`)));
        }
        options.push(this.horizontalLine());

        if (poll.options.length) {
            return [
                {
                    columns: [
                        {
                            width: '*',
                            stack: [
                                {
                                    ol: poll.options.map(o => ({
                                        text: o.getTitle()
                                    }))
                                }
                            ]
                        }
                    ],
                    columnGap: 20
                },
                {
                    stack: options
                }
            ];
        }

        return [options, this.horizontalLine()];
    }

    private selectionBallotForm(config: ViewPollConfigSelection): Content {
        const content = [];
        const poll = config.poll;
        content.push(this.getMeta(config.poll));
        for (const option of poll.options) {
            content.push(this.createBallotOption(option.getOptionTitleShort()));
        }

        content.push(this.horizontalLine());

        return content;
    }

    private ratingApprovalBallotForm(config: ViewPollConfigRatingApproval): Content {
        const content = [];
        const poll = config.poll;
        content.push(this.getMeta(config.poll));
        content.push({
            columns: [
                {
                    width: `*`,
                    text: ``
                },
                {
                    width: 50,
                    text: this.translate.instant(`Yes`),
                    alignment: `center`
                },
                {
                    width: 50,
                    text: this.translate.instant(`No`),
                    alignment: `center`
                },
                config.allow_abstain
                    ? {
                          width: 50,
                          text: this.translate.instant(`Abstain`),
                          alignment: `center`
                      }
                    : []
            ],
            columnGap: 20,
            margin: [0, 6, 0, 0]
        });
        for (const option of poll.options) {
            const BallotCircleDimensions = { yDistance: 6, size: 8 };
            content.push(this.horizontalLine());
            content.push({
                margin: [0, 6, 0, 2],
                columns: [
                    {
                        width: `*`,
                        text: option.getOptionTitleShort(),
                        style: `poll_option_score`
                    },
                    {
                        width: 50,
                        canvas: this.drawCircle(BallotCircleDimensions.yDistance, BallotCircleDimensions.size),
                        alignment: `center`
                    },
                    {
                        width: 50,
                        canvas: this.drawCircle(BallotCircleDimensions.yDistance, BallotCircleDimensions.size),
                        alignment: `center`
                    },
                    config.allow_abstain
                        ? {
                              width: 50,
                              canvas: this.drawCircle(BallotCircleDimensions.yDistance, BallotCircleDimensions.size),
                              alignment: `center`
                          }
                        : []
                ],
                columnGap: 20
            });
        }

        content.push(this.horizontalLine());
        return content;
    }

    private ratingScoreBallotForm(config: ViewPollConfigRatingScore): Content {
        const content = [];
        const poll = config.poll;
        content.push(this.getMeta(config.poll));
        for (const option of poll.options) {
            const BoxDimensions = { yDistance: 0, size: 22 };
            content.push(this.horizontalLine());
            content.push({
                margin: [0, 8, 0, 4],
                columns: [
                    {
                        width: `*`,
                        text: option.getOptionTitleShort(),
                        fontSize: 12,
                        margin: [0, 5]
                    },
                    {
                        width: BoxDimensions.size * 2,
                        canvas: [
                            {
                                type: `rect`,
                                x: 0,
                                y: BoxDimensions.yDistance,
                                lineColor: `black`,
                                w: BoxDimensions.size * 2,
                                h: BoxDimensions.size
                            }
                        ]
                    }
                ],
                columnGap: 20
            });
        }

        content.push(this.horizontalLine());
        return content;
    }

    private getHeader(poll: ViewPoll): Content {
        const header: Content = [
            {
                text: this.translate.instant(`Ballot paper`),
                style: 'title'
            },
            {
                text: poll.getContentObjectTitle() || ``,
                style: 'heading1',
                margin: [0, 0, 0, 0]
            },
            {
                text: poll.title || ``,
                style: 'heading2'
            }
        ];

        const co = poll.getContentObject();
        if (co instanceof ViewAssignment && co.default_poll_description) {
            header.push({
                text: co.default_poll_description,
                style: 'headerText'
            });
        }

        return header;
    }

    private getMeta(poll: ViewPoll): Content {
        const config = poll.config;
        if (config.min_options_amount > 1 || config.max_options_amount > 1) {
            const text = [];
            if (config.min_options_amount === config.max_options_amount) {
                text.push(this.translate.instant(`Select {{num}} options`, { num: config.min_options_amount }));
            } else {
                if (config.min_options_amount > 1 && config.max_options_amount > 1) {
                    text.push(
                        this.translate.instant(`Select at least {{min}} and no more than {{max}} options`, {
                            min: config.min_options_amount,
                            max: config.max_options_amount
                        })
                    );
                } else if (config.min_options_amount > 1) {
                    text.push(
                        this.translate.instant(`Select at least {{num}} options`, { num: config.min_options_amount })
                    );
                } else {
                    text.push(
                        this.translate.instant(`Select at most {{num}} options`, { num: config.max_options_amount })
                    );
                }
            }

            if (config instanceof ViewPollConfigRatingScore) {
                if (config.min_vote_sum === config.max_vote_sum) {
                    text.push(this.translate.instant(`Select {{num}} options`, { num: config.min_vote_sum }));
                } else {
                    if (config.min_vote_sum > 1 && config.max_vote_sum > 1) {
                        text.push(
                            this.translate.instant(`Cast at least {{min}} and no more than {{max}} votes`, {
                                min: config.min_vote_sum,
                                max: config.max_vote_sum
                            })
                        );
                    } else if (config.min_vote_sum > 1) {
                        text.push(this.translate.instant(`Cast at least {{num}} votes`, { num: config.min_vote_sum }));
                    } else {
                        text.push(
                            this.translate.instant(`Cast a maximum of {{num}} votes`, { num: config.max_vote_sum })
                        );
                    }
                }

                if (config.max_votes_per_option) {
                    text.push(
                        this.translate.instant(`Cast a maximum of {{num}} votes per option`, {
                            num: config.max_votes_per_option
                        })
                    );
                }
            }

            return {
                text: text.map(t => t + `\n`),
                alignment: `right`,
                style: ['boldText']
            };
        }

        return [];
    }

    private horizontalLine(): Content {
        return {
            canvas: [
                {
                    type: 'line',
                    x1: 0,
                    y1: 0,
                    x2: 595.28 - this.pdfExport.pageMarginPointsLeft - this.pdfExport.pageMarginPointsRight,
                    y2: 0,
                    lineWidth: 1,
                    lineColor: '#cccccc'
                }
            ],
            margin: [0, 8, 0, 8]
        };
    }

    /**
     * Creates an entry for an option (a label with a circle)
     *
     * @returns pdfMake definitions
     */
    private createBallotOption(decision?: string): Content {
        const BallotCircleDimensions = { yDistance: 6, size: 8 };
        return [
            this.horizontalLine(),
            {
                margin: [BallotCircleDimensions.size, 10, 0, 6],
                columns: [
                    {
                        width: `*`,
                        text: decision || ``
                    },
                    {
                        width: 15,
                        canvas: this.drawCircle(BallotCircleDimensions.yDistance, BallotCircleDimensions.size)
                    }
                ]
            }
        ];
    }

    /**
     * Helper to draw a circle on its position on the ballot paper
     *
     * @param y vertical offset
     * @param size the size of the circle
     * @returns an array containing one circle definition for pdfMake
     */
    private drawCircle(y: number, size: number): any {
        return [
            {
                type: `ellipse`,
                x: 0,
                y,
                lineColor: `black`,
                r1: size,
                r2: size
            }
        ];
    }
}

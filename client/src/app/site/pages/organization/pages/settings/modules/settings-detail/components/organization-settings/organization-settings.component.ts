import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { FormControl, FormGroup } from '@angular/forms';
import { Selectable } from '@app/domain/interfaces';
import { objectToFormattedString } from '@app/infrastructure/utils';
import { createEmailValidator } from '@app/infrastructure/utils/validators/email';
import { BaseComponent } from '@app/site/base/base.component';
import { ORGANIZATION_ID } from '@app/site/pages/organization/services/organization.service';
import { OrganizationControllerService } from '@app/site/pages/organization/services/organization-controller.service';
import { ViewOrganization } from '@app/site/pages/organization/view-models/view-organization';
import { OperatorService } from '@app/site/services/operator.service';
import { TimeZoneService } from '@app/site/services/time-zone.service';
import { _ } from '@ngx-translate/core';

enum MappingItemType {
    STRUCTURE_LEVEL = `structure_level`,
    NUMBER = `number`,
    VOTE_WEIGHT = `vote_weight`,
    PRESENT = `present`,
    COMMENT = `comment`
}

/**
 * Determine type for Mapping Choices items
 */
const MappingTypeChoices = [
    { key: MappingItemType.STRUCTURE_LEVEL, name: _(`Structure level`) },
    { key: MappingItemType.NUMBER, name: _(`Participant number`) },
    { key: MappingItemType.VOTE_WEIGHT, name: _(`Vote weight`) },
    { key: MappingItemType.PRESENT, name: _(`Present Status`) },
    { key: MappingItemType.COMMENT, name: _(`Comment`) }
];

@Component({
    selector: `os-organization-settings`,
    templateUrl: `./organization-settings.component.html`,
    styleUrls: [`./organization-settings.component.scss`],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class OrganizationSettingsComponent extends BaseComponent {
    public timeZoneInput = viewChild<ElementRef<HTMLInputElement>>('timeZoneInput');

    public readonly pageTitle = _(`Settings`);

    public translations: Record<string, string> = {
        start: `Start`,
        end: `End`,
        inter: `Between`
    };

    public mappingChoices = MappingTypeChoices;

    public mapperForm = new FormGroup({
        id: new FormControl<number | null>(null),
        group_external_ids: new FormControl<string[]>([``]),
        weight: new FormControl<number | null>(null),
    });

    public conditionForm = new FormGroup({
        mapper_id: new FormControl<number | null>(null),
        idm_field: new FormControl<string>(``),
        regex: new FormControl<string>(``)
    });

    public mappingForm = new FormGroup({
        mapper_id: new FormControl<number | null>(null),
        idm_field: new FormControl<string>(``),
        os_field: new FormControl<MappingItemType | null>(null),
        default_value: new FormControl<string>(``),
        allow_update: new FormControl<boolean>(false),
        override_default: new FormControl<boolean>(false)
    });

    public orgaSettingsForm: UntypedFormGroup | null = null;

    public get hasEdits(): boolean {
        return this.orgaSettingsForm?.dirty || false;
    }

    public get ssoConfigRows(): number {
        return this._ssoConfigRows;
    }

    private _ssoConfigRows = 3;

    private _currentOrgaSettings: ViewOrganization | null = null;

    private formBuilder = inject(UntypedFormBuilder);
    private controller = inject(OrganizationControllerService);
    private operator = inject(OperatorService);
    private timeZone = inject(TimeZoneService);

    private timeZones = this.timeZone.getAvailableTimeZones();
    public filteredTimeZones = signal<string[]>(this.timeZones.slice());

    public constructor() {
        super();
        super.setTitle(this.pageTitle);

        this.subscribeOrganizationData();
    }

    public revertChanges(): void {
        if (this.orgaSettingsForm) {
            this.updateForm(this._currentOrgaSettings!);
            this.markFormAsClean();
        }
    }

    public filterTimezones(): void {
        const filterValue = this.timeZoneInput()?.nativeElement.value ?? ``;
        if (filterValue !== this.orgaSettingsForm.get(`time_zone`).getRawValue()) {
            this.filteredTimeZones.set(this.timeZones.filter(o => o.toLowerCase().includes(filterValue.toLowerCase())));
        } else {
            this.filteredTimeZones.set(this.timeZones);
        }
    }

    public getAdditionallySearchedValuesFn(item: Selectable): string[] {
        return [item.getTitle()];
    }

    public onSubmit(): void {
        const { ...payload }: any = this.orgaSettingsForm!.value;
        payload.saml_attr_mapping = payload.saml_attr_mapping
            ? JSON.stringify(JSON.parse(payload.saml_attr_mapping as string))
            : null;
        console.log(payload);
        for (const key of Object.keys(payload)) {
            if (this.orgaSettingsForm.get(key).pristine) {
                delete payload[key];
            }
        }
        this.controller
            .update(payload)
            .then(() => this.markFormAsClean())
            .catch(this.raiseError);
    }

    private subscribeOrganizationData(): void {
        this.subscriptions.push(
            this.controller.getViewModelObservable(ORGANIZATION_ID).subscribe(orga => {
                this._currentOrgaSettings = orga;
                if (orga) {
                    if (!this.orgaSettingsForm) {
                        this.orgaSettingsForm = this.createForm();
                    }
                    if (!this.hasEdits) {
                        this.updateForm(orga);
                    }
                }
            })
        );
    }

    private createForm(): UntypedFormGroup {
        let rawSettingsForm: any = {};
        if (this._currentOrgaSettings) {
            rawSettingsForm = {
                name: [this._currentOrgaSettings.name],
                description: [this._currentOrgaSettings.description],
                legal_notice: [this._currentOrgaSettings.legal_notice],
                privacy_policy: [this._currentOrgaSettings.privacy_policy],
                login_text: [this._currentOrgaSettings.login_text],
                users_email_body: [this._currentOrgaSettings.users_email_body],
                users_email_replyto: [this._currentOrgaSettings.users_email_replyto, [createEmailValidator()]],
                users_email_sender: [this._currentOrgaSettings.users_email_sender],
                users_email_subject: [this._currentOrgaSettings.users_email_subject],
                default_language: [this._currentOrgaSettings.default_language],
                time_zone: [this._currentOrgaSettings.time_zone],
                require_duplicate_from: [this._currentOrgaSettings.require_duplicate_from ?? false],
                enable_anonymous: [this._currentOrgaSettings.enable_anonymous ?? false],
                disable_forward_with_attachments: [this._currentOrgaSettings.disable_forward_with_attachments ?? false],
                restrict_editing_same_level_committee_admins: [
                    this._currentOrgaSettings.restrict_editing_same_level_committee_admins ?? false
                ],
                restrict_edit_forward_committees: [this._currentOrgaSettings.restrict_edit_forward_committees ?? false],
                saml_login_button_text: [this._currentOrgaSettings.saml_login_button_text],
                idm_committee_management_key: [this._currentOrgaSettings.idm_committee_management_key],
                idm_organization_management_key: [this._currentOrgaSettings.idm_organization_management_key],
                saml_attr_mapping: [
                    this._currentOrgaSettings.saml_attr_mapping &&
                    typeof this._currentOrgaSettings.saml_attr_mapping !== `string`
                        ? JSON.stringify(this._currentOrgaSettings.saml_attr_mapping)
                        : this._currentOrgaSettings.saml_attr_mapping
                ],
                saml_metadata_idp: [this._currentOrgaSettings.saml_metadata_idp],
                saml_metadata_sp: [this._currentOrgaSettings.saml_metadata_sp],
                saml_private_key: [this._currentOrgaSettings.saml_private_key]
            };
            if (this.operator.isSuperAdmin) {
                rawSettingsForm = {
                    ...rawSettingsForm,
                    url: [this._currentOrgaSettings.url],
                    reset_password_verbose_errors: [this._currentOrgaSettings.reset_password_verbose_errors],
                    enable_electronic_voting: [this._currentOrgaSettings.enable_electronic_voting],
                    enable_chat: [this._currentOrgaSettings.enable_chat],
                    limit_of_meetings: [this._currentOrgaSettings.limit_of_meetings ?? 0],
                    limit_of_users: [this._currentOrgaSettings.limit_of_users ?? 0],
                    saml_enabled: [this._currentOrgaSettings.saml_enabled ?? false]
                };
            }
        } else {
            console.warn(`no Organization loaded`);
        }
        return this.formBuilder.group(rawSettingsForm);
    }

    private markFormAsClean(): void {
        if (this.orgaSettingsForm) {
            this.orgaSettingsForm.markAsUntouched();
            this.orgaSettingsForm.markAsPristine();
        }
    }

    private updateForm(viewOrganization: ViewOrganization): void {
        if (!this.orgaSettingsForm) {
            return;
        }
        const { ...patchMeeting }: any = viewOrganization.organization;
        if (patchMeeting.saml_attr_mapping) {
            const attrMapping = objectToFormattedString(patchMeeting.saml_attr_mapping);
            patchMeeting.saml_attr_mapping = attrMapping;
            this._ssoConfigRows = attrMapping.split(`\n`).length;
        }

        this.orgaSettingsForm!.patchValue(patchMeeting);
    }
}

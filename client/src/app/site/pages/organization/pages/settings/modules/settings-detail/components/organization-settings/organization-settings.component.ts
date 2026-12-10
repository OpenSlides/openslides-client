import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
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

        const saml_attr_json_list = [
            `title`,
            `first_name`,
            `last_name`,
            `email`,
            `gender`,
            `pronoun`,
            `is_active`,
            `is_physical_person`,
            `member_number`
        ];

        let json_saml_setting = {};
        let changed_saml_sttr_mapping = false;
        let saml_is_pristine = true;
        for (const key of saml_attr_json_list) {
            if (this.orgaSettingsForm.get(key).dirty) {
                saml_is_pristine = false;
                break;
            }
        }
        if (!saml_is_pristine) {
            for (const key in payload) {
                if (saml_attr_json_list.includes(key) && payload[key] !== null) {
                    if (!changed_saml_sttr_mapping) {
                        changed_saml_sttr_mapping = true;
                        this.orgaSettingsForm.get(`saml_attr_mapping`).markAsDirty();
                        json_saml_setting = { ...json_saml_setting, saml_id: `username` };
                    }
                    if (payload[key] !== ``) {
                        json_saml_setting = { ...json_saml_setting, [key]: payload[key] };
                    }
                    delete payload[key];
                }
            }
        }

        payload.saml_attr_mapping = json_saml_setting ? JSON.stringify(json_saml_setting as string) : null;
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
                idm_identity_key: [this._currentOrgaSettings.idm_identity_key],
                idm_committee_management_key: [this._currentOrgaSettings.idm_committee_management_key],
                idm_organization_management_key: [this._currentOrgaSettings.idm_organization_management_key],
                saml_attr_mapping: [
                    this._currentOrgaSettings.saml_attr_mapping &&
                    typeof this._currentOrgaSettings.saml_attr_mapping !== `string`
                        ? JSON.stringify(this._currentOrgaSettings.saml_attr_mapping)
                        : this._currentOrgaSettings.saml_attr_mapping
                ],
                title: [this._currentOrgaSettings.saml_attr_mapping.title],
                first_name: [this._currentOrgaSettings.saml_attr_mapping.first_name],
                last_name: [this._currentOrgaSettings.saml_attr_mapping.last_name],
                email: [this._currentOrgaSettings.saml_attr_mapping.email],
                gender: [this._currentOrgaSettings.saml_attr_mapping.gender],
                pronoun: [this._currentOrgaSettings.saml_attr_mapping.pronoun],
                is_active: [this._currentOrgaSettings.saml_attr_mapping.is_active],
                is_physical_person: [this._currentOrgaSettings.saml_attr_mapping.is_physical_person],
                member_number: [this._currentOrgaSettings.saml_attr_mapping.member_number],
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

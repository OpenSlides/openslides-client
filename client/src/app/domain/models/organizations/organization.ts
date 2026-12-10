import { UnsafeHtml } from '@app/domain/definitions/key-types';

import { Id } from '../../definitions/key-types';
import { BaseModel } from '../base/base-model';

export class OrganizationAction {
    public static readonly UPDATE = `organization.update`;
}

export class OrganizationSetting {
    public name!: string;
    public description!: string;
    public legal_notice!: string;
    public privacy_policy!: string;
    public login_text!: string;
    public theme_id!: Id; // (theme/theme_for_organization_id);
    public url!: string;
    public reset_password_verbose_errors!: boolean;
    public enable_electronic_voting!: boolean;
    public enable_chat!: boolean;
    public limit_of_meetings!: number;
    public limit_of_users!: number;
    public default_language!: string;
    public require_duplicate_from!: boolean;
    public disable_forward_with_attachments!: boolean;
    public enable_anonymous!: boolean;
    public restrict_editing_same_level_committee_admins!: boolean;
    public restrict_edit_forward_committees!: boolean;

    public users_email_sender!: string; // default: OpenSlides
    public users_email_subject!: string; // default: OpenSlides access data
    public users_email_replyto!: string;
    public users_email_body!: UnsafeHtml;

    public saml_enabled!: boolean; // default: false
    public saml_login_button_text!: string;
    public idm_identity_key: string;
    public idm_committee_management_key!: string;
    public idm_organization_management_key!: string;
    public saml_attr_mapping!: saml_attr_setting;
    public saml_metadata_idp!: string;
    public saml_metadata_sp!: string;
    public saml_private_key!: string;
}

interface saml_attr_setting {
    saml_id: string;
    title: string;
    first_name: string;
    last_name: string;
    email: string;
    gender: string;
    pronoun: string;
    is_active: string;
    is_physical_person: string;
    member_number: string;
}

export class Organization extends BaseModel<Organization> {
    public static COLLECTION = `organization`;

    public name!: string;
    public description!: string;

    public committee_ids!: Id[]; // (committee/organization_id)[];
    public user_ids!: Id[]; // (user/organization_id)[];
    public resource_ids!: Id[]; // (resource/organization_id)[];
    public organization_tag_ids!: Id[]; // (organization_tag/organization_id)[];
    public theme_ids!: Id[]; // (theme/organization_id);
    public active_meeting_ids!: Id[]; // (meeting/is_active_in_organization_id)[];
    public archived_meeting_ids!: Id[]; // (meeting/is_archived_in_organization_id)[];
    public template_meeting_ids!: Id[]; // (meeting/template_for_organization_id)[];
    public mediafile_ids!: Id[];
    public gender_ids!: Id[]; // (gender/organization_id);
    public idm_mapper_ids!: Id[]; // (idm_mapper/organization_id)[];
    public published_mediafile_ids!: Id[];
    public time_zone!: string;

    public constructor(input?: any) {
        super(Organization.COLLECTION, input);
    }

    public static readonly REQUESTABLE_FIELDS: (keyof Organization)[] = [
        `id`,
        `name`,
        `description`,
        `legal_notice`,
        `privacy_policy`,
        `login_text`,
        `reset_password_verbose_errors`,
        `gender_ids`,
        `disable_forward_with_attachments`,
        `restrict_edit_forward_committees`,
        `enable_electronic_voting`,
        `enable_chat`,
        `limit_of_meetings`,
        `limit_of_users`,
        `default_language`,
        `time_zone`,
        `require_duplicate_from`,
        `enable_anonymous`,
        `restrict_editing_same_level_committee_admins`,
        `saml_enabled`,
        `saml_login_button_text`,
        `saml_attr_mapping`,
        `saml_metadata_idp`,
        `saml_metadata_sp`,
        `saml_private_key`,
        `idm_identity_key`,
        `idm_organization_management_key`,
        `idm_committee_management_key`,
        `idm_mapper_ids`,
        `committee_ids`,
        `active_meeting_ids`,
        `archived_meeting_ids`,
        `template_meeting_ids`,
        `organization_tag_ids`,
        `theme_id`,
        `theme_ids`,
        `mediafile_ids`,
        `published_mediafile_ids`,
        `user_ids`,
        `users_email_sender`,
        `users_email_replyto`,
        `users_email_subject`,
        `users_email_body`,
        `url`
    ];
}

export interface Organization extends OrganizationSetting {}

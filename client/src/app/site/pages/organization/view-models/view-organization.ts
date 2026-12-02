import { Organization } from '@app/domain/models/organizations/organization';

import { BaseViewModel, ViewModelRelations } from '../../../base/base-view-model';
import { ViewMediafile } from '../../meetings/pages/mediafiles/view-models/view-mediafile';
import { ViewMeeting } from '../../meetings/view-models/view-meeting';
import { ViewUser } from '../../meetings/view-models/view-user';
import { ViewGender } from '../pages/accounts/pages/gender/view-models/view-gender';
import { ViewCommittee } from '../pages/committees/view-models/view-committee';
import { ViewTheme } from '../pages/designs/view-models/view-theme';
import { ViewOrganizationTag } from '../pages/organization-tags/view-models/view-organization-tag';
import { ViewResource } from '../pages/resources/view-models/view-resource';
import { ViewIdmMapper } from './view-idm-mapper';

export class ViewOrganization extends BaseViewModel<Organization> {
    public static COLLECTION = Organization.COLLECTION;

    public get organization(): Organization {
        return this._model;
    }
}
interface IOrganizationRelations {
    committees: ViewCommittee[];
    resources: ViewResource[];
    organization_tags: ViewOrganizationTag[];
    active_meetings: ViewMeeting[];
    archived_meetings: ViewMeeting[];
    template_meetings: ViewMeeting[];
    mediafiles: ViewMediafile[];
    theme: ViewTheme;
    themes: ViewTheme[];
    users: ViewUser[];
    genders: ViewGender[];
    idm_mappers: ViewIdmMapper[];
    published_mediafiles: ViewMediafile[];
}
export interface ViewOrganization extends Organization, ViewModelRelations<IOrganizationRelations> {}

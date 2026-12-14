import { Service } from '@angular/core';
import { Id } from '@app/domain/definitions/key-types';
import { Identifiable } from '@app/domain/interfaces';
import { IdmMapping } from '@app/domain/models/idm/idm-mapping';
import { BaseRepository } from '@app/gateways/repositories/base-repository';
import { ViewIdmMapping } from '@app/site/pages/organization/view-models/view-idm-mapping';

import { Action } from '../../actions/action';
import { IdmMappingAction } from './idm-mapping.action';

@Service()
export class IdmMappingRepositoryService extends BaseRepository<ViewIdmMapping, IdmMapping> {
    public baseModelCtor = IdmMapping;

    public getVerboseName = (plural?: boolean): string =>
        this.translate.instant(plural ? `IDM mappings` : `IDM mapping`);

    public getTitle = (viewModel: ViewIdmMapping): string => viewModel.idm_field ?? ``;

    public create(...mappings: Partial<IdmMapping>[]): Action<Identifiable> {
        const payload = mappings.map(mapping => ({
            mapper_id: mapping.mapper_id,
            idm_field: mapping.idm_field,
            os_field: mapping.os_field,
            default_value: mapping.default_value,
            allow_update: mapping.allow_update,
            override_default: mapping.override_default
        }));
        return this.createAction(IdmMappingAction.CREATE, payload);
    }

    public update(update: Partial<IdmMapping>, id: Id): Action<void> {
        const payload = {
            id,
            idm_field: update.idm_field,
            os_field: update.os_field,
            default_value: update.default_value,
            allow_update: update.allow_update,
            override_default: update.override_default
        };
        return this.createAction(IdmMappingAction.UPDATE, payload);
    }

    public delete(...ids: Id[]): Action<void> {
        const payload = ids.map(id => ({ id }));
        return this.createAction(IdmMappingAction.DELETE, payload);
    }
}

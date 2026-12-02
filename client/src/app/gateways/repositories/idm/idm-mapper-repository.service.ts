import { Service } from '@angular/core';
import { Id } from '@app/domain/definitions/key-types';
import { Identifiable } from '@app/domain/interfaces';
import { IdmMapper } from '@app/domain/models/idm/idm-mapper';
import { BaseRepository } from '@app/gateways/repositories/base-repository';
import { ViewIdmMapper } from '@app/site/pages/organization/view-models/view-idm-mapper';

import { Action } from '../../actions/action';
import { IdmMapperAction } from './idm-mapper.action';

@Service()
export class IdmMapperRepositoryService extends BaseRepository<ViewIdmMapper, IdmMapper> {
    public baseModelCtor = IdmMapper;

    public getVerboseName = (plural?: boolean): string => this.translate.instant(plural ? `IDM mappers` : `IDM mapper`);

    public getTitle = (viewModel: ViewIdmMapper): string => viewModel.group_external_ids?.join(`, `) ?? ``;

    public create(...mappers: Partial<IdmMapper>[]): Action<Identifiable> {
        const payload = mappers.map(mapper => ({
            group_external_ids: mapper.group_external_ids
        }));
        return this.createAction(IdmMapperAction.CREATE, payload);
    }

    public update(update: Partial<IdmMapper>, id: Id): Action<void> {
        const payload = {
            id,
            group_external_ids: update.group_external_ids
        };
        return this.createAction(IdmMapperAction.UPDATE, payload);
    }

    public sort(idmMapperIds: Id[]): Action<void> {
        const payload = {
            idm_mapper_ids: idmMapperIds
        };
        return this.createAction(IdmMapperAction.SORT, payload);
    }

    public delete(...ids: Id[]): Action<void> {
        const payload = ids.map(id => ({ id }));
        return this.createAction(IdmMapperAction.DELETE, payload);
    }
}

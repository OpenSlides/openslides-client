import { Service } from '@angular/core';
import { Id } from '@app/domain/definitions/key-types';
import { Identifiable } from '@app/domain/interfaces';
import { IdmCondition } from '@app/domain/models/idm/idm-condition';
import { BaseRepository } from '@app/gateways/repositories/base-repository';
import { ViewIdmCondition } from '@app/site/pages/organization/view-models/view-idm-condition';

import { Action } from '../../actions/action';
import { IdmConditionAction } from './idm-condition.action';

@Service()
export class IdmConditionRepositoryService extends BaseRepository<ViewIdmCondition, IdmCondition> {
    public baseModelCtor = IdmCondition;

    public getVerboseName = (plural?: boolean): string =>
        this.translate.instant(plural ? `IDM conditions` : `IDM condition`);

    public getTitle = (viewModel: ViewIdmCondition): string => viewModel.idm_field ?? ``;

    public create(...conditions: Partial<IdmCondition>[]): Action<Identifiable> {
        const payload = conditions.map(condition => ({
            mapper_id: condition.mapper_id,
            idm_field: condition.idm_field,
            regex: condition.regex
        }));
        return this.createAction(IdmConditionAction.CREATE, payload);
    }

    public update(update: Partial<IdmCondition>, id: Id): Action<void> {
        const payload = {
            id,
            idm_field: update.idm_field,
            regex: update.regex
        };
        return this.createAction(IdmConditionAction.UPDATE, payload);
    }

    public delete(...ids: Id[]): Action<void> {
        const payload = ids.map(id => ({ id }));
        return this.createAction(IdmConditionAction.DELETE, payload);
    }
}

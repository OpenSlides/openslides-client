import { IdmCondition } from '@app/domain/models/idm/idm-condition';
import { BaseViewModel, ViewModelRelations } from '@app/site/base/base-view-model';

import { ViewIdmMapper } from './view-idm-mapper';

export class ViewIdmCondition extends BaseViewModel<IdmCondition> {
    public static readonly COLLECTION = IdmCondition.COLLECTION;
    protected _collection = IdmCondition.COLLECTION;

    public get idmCondition(): IdmCondition {
        return this._model;
    }
}

interface IIdmConditionRelations {
    mapper: ViewIdmMapper;
}

export interface ViewIdmCondition extends IdmCondition, ViewModelRelations<IIdmConditionRelations> {}

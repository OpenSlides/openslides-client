import { IdmMapper } from '@app/domain/models/idm/idm-mapper';
import { BaseViewModel, ViewModelRelations } from '@app/site/base/base-view-model';

import { ViewIdmCondition } from './view-idm-condition';
import { ViewIdmMapping } from './view-idm-mapping';
import { ViewOrganization } from './view-organization';

export class ViewIdmMapper extends BaseViewModel<IdmMapper> {
    public static readonly COLLECTION = IdmMapper.COLLECTION;
    protected _collection = IdmMapper.COLLECTION;

    public get idmMapper(): IdmMapper {
        return this._model;
    }
}

interface IIdmMapperRelations {
    organization: ViewOrganization;
    conditions: ViewIdmCondition[];
    mappings: ViewIdmMapping[];
}

export interface ViewIdmMapper extends IdmMapper, ViewModelRelations<IIdmMapperRelations> {}

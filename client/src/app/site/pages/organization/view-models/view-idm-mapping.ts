import { IdmMapping } from '@app/domain/models/idm/idm-mapping';
import { BaseViewModel, ViewModelRelations } from '@app/site/base/base-view-model';

import { ViewIdmMapper } from './view-idm-mapper';

export class ViewIdmMapping extends BaseViewModel<IdmMapping> {
    public static readonly COLLECTION = IdmMapping.COLLECTION;
    protected _collection = IdmMapping.COLLECTION;

    public get idmMapping(): IdmMapping {
        return this._model;
    }
}

interface IIdmMappingRelations {
    mapper: ViewIdmMapper;
}

export interface ViewIdmMapping extends IdmMapping, ViewModelRelations<IIdmMappingRelations> {}

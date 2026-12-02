import { IdmCondition } from '@app/domain/models/idm/idm-condition';
import { IdmMapper } from '@app/domain/models/idm/idm-mapper';
import { IdmMapping } from '@app/domain/models/idm/idm-mapping';
import { AppConfig } from '@app/infrastructure/definitions/app-config';
import { ViewIdmCondition } from '@app/site/pages/organization/view-models/view-idm-condition';
import { ViewIdmMapper } from '@app/site/pages/organization/view-models/view-idm-mapper';
import { ViewIdmMapping } from '@app/site/pages/organization/view-models/view-idm-mapping';

import { IdmConditionRepositoryService } from './idm-condition-repository.service';
import { IdmMapperRepositoryService } from './idm-mapper-repository.service';
import { IdmMappingRepositoryService } from './idm-mapping-repository.service';

export const IdmAppConfig: AppConfig = {
    name: `idm`,
    models: [
        {
            model: IdmMapper,
            viewModel: ViewIdmMapper,
            repository: IdmMapperRepositoryService
        },
        {
            model: IdmCondition,
            viewModel: ViewIdmCondition,
            repository: IdmConditionRepositoryService
        },
        {
            model: IdmMapping,
            viewModel: ViewIdmMapping,
            repository: IdmMappingRepositoryService
        }
    ]
};

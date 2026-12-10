import { Service } from '@angular/core';
import { Id } from '@app/domain/definitions/key-types';
import { TreeIdNode } from '@app/infrastructure/definitions/tree';
import { _ } from '@ngx-translate/core';

import { Identifiable } from '../../../domain/interfaces/identifiable';
import { StructureLevel } from '../../../domain/models/structure-levels/structure-level';
import { ViewStructureLevel } from '../../../site/pages/meetings/pages/participants/pages/structure-levels/view-models/view-structure-level';
import { Action } from '../../actions/action';
import { BaseMeetingRelatedRepository } from '../base-meeting-related-repository';
import { StructureLevelAction } from './structure-level.action';

@Service()
export class StructureLevelRepositoryService extends BaseMeetingRelatedRepository<ViewStructureLevel, StructureLevel> {
    public baseModelCtor = StructureLevel;

    public getVerboseName = (plural?: boolean): string => (plural ? _(`Structure levels`) : _(`Structure level`));
    public getTitle = (viewModel: ViewStructureLevel): string => viewModel.name;

    public create(structureLevel: any, meeting_id: Id = this.activeMeetingId): Action<Identifiable> {
        const models = Array.isArray(structureLevel) ? structureLevel : [structureLevel];
        const payload: any[] = models.map(model => ({
            meeting_id: model.meeting_id || meeting_id,
            name: model.name,
            color: model.color
        }));
        return this.createAction(StructureLevelAction.CREATE, payload);
    }

    public update(viewModel: any | any[], id?: Id): Action<void> {
        const models = Array.isArray(viewModel) ? viewModel : [viewModel];
        const payload: any[] = models.map(model => ({
            id: model.id ?? id,
            name: model.name,
            color: model.color
        }));
        return this.createAction(StructureLevelAction.UPDATE, payload);
    }

    public delete(...ids: Id[]): Action<void> {
        const payload = ids.map(id => ({ id }));
        return this.createAction(StructureLevelAction.DELETE, payload);
    }

    public async sortItems(data: TreeIdNode[]): Promise<void> {
        const payload = { meeting_id: this.activeMeetingId, tree: data };
        await this.createAction(StructureLevelAction.SORT, payload);
    }
}

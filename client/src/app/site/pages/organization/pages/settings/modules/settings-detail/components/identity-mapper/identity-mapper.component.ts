import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Id } from '@app/domain/definitions/key-types';
import { IdmMapperRepositoryService } from '@app/gateways/repositories/idm/idm-mapper-repository.service';
import { BaseComponent } from '@app/site/base/base.component';
import { ViewIdmMapper } from '@app/site/pages/organization/view-models/view-idm-mapper';
import { EditableListComponent } from '@app/ui/modules/editable-list/components/editable-list/editable-list.component';
import { PromptService } from '@app/ui/modules/prompt-dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { IdentityMapperDialogComponent } from '../identity-mapper-dialog/identity-mapper-dialog.component';

@Component({
    selector: `os-identity-mapper`,
    templateUrl: `./identity-mapper.component.html`,
    styleUrls: [`./identity-mapper.component.scss`],
    imports: [MatButtonModule, MatCardModule, MatIconModule, EditableListComponent, TranslatePipe]
})
export class IdentityMapperComponent extends BaseComponent {
    private readonly mapperRepo = inject(IdmMapperRepositoryService);
    private readonly dialog = inject(MatDialog);
    private readonly promptService = inject(PromptService);

    public readonly mappers = toSignal(
        this.mapperRepo
            .getViewModelListObservable()
            .pipe(map(list => [...list].sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0)))),
        { initialValue: [] as ViewIdmMapper[] }
    );

    public readonly getMapperTitle = (mapper: ViewIdmMapper): string => mapper.group_external_ids?.join(`, `) ?? ``;

    public readonly trackMapperById = (mapper: ViewIdmMapper): Id => mapper.id;

    public openMapperDialog(mapper: ViewIdmMapper | null = null): void {
        this.dialog.open(IdentityMapperDialogComponent, {
            data: mapper,
            maxWidth: `90vw`
        });
    }

    public async onSort(sortedMappers: ViewIdmMapper[]): Promise<void> {
        try {
            await this.mapperRepo.sort(sortedMappers.map(m => m.id)).resolve();
        } catch (e) {
            this.raiseError(e);
        }
    }

    public async onDelete(mapper: ViewIdmMapper): Promise<void> {
        const title = this.translate.instant(`Are you sure you want to delete this identity mapper?`);
        const content = this.getMapperTitle(mapper);
        if (await this.promptService.open(title, content)) {
            try {
                await this.mapperRepo.delete(mapper.id).resolve();
            } catch (e) {
                this.raiseError(e);
            }
        }
    }
}

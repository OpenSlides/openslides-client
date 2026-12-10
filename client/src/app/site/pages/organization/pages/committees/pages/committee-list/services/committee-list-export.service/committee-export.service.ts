import { inject, Service } from '@angular/core';
import { CsvColumnsDefinition } from '@app/gateways/export/csv-export.service';
import { CsvExportForBackendService } from '@app/gateways/export/csv-export.service/csv-export-for-backend.service';
import { TranslateService } from '@ngx-translate/core';

import { ViewCommittee } from '../../../../view-models/view-committee';

@Service()
export class CommitteeExportService {
    private translate = inject(TranslateService);
    private csvExport = inject(CsvExportForBackendService);

    public export(committees: ViewCommittee[]): void {
        const properties: CsvColumnsDefinition<ViewCommittee> = [
            {
                property: `name`
            },
            {
                property: `description`
            },
            {
                property: `identity_key`
            },
            {
                label: `organization_tags`,
                map: model => model.organization_tags.map(tag => tag.name).join(`,`)
            },
            {
                label: `forward_to_committees`,
                map: model => model.forward_to_committees.map(committee => committee.name).join(`,`)
            },
            {
                label: `managers`,
                map: model =>
                    model
                        .getManagers()
                        .map(manager => manager.username)
                        .join(`, `)
            },
            {
                label: `parent`,
                map: model => model.parent?.name
            }
        ];
        const filename = `${this.translate.instant(`Committees`)}.csv`;
        this.csvExport.export(committees, properties, filename);
    }
}

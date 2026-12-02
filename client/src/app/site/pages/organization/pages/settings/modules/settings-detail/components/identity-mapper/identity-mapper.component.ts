import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { IdmMappingOsField } from '@app/domain/models/idm/idm-mapping';
import { _, TranslatePipe } from '@ngx-translate/core';

/**
 * Determine type for Mapping Choices items
 */
const MappingTypeChoices = [
    { key: IdmMappingOsField.STRUCTURE_LEVEL_IDS, name: _(`Structure level`) },
    { key: IdmMappingOsField.NUMBER, name: _(`Participant number`) },
    { key: IdmMappingOsField.VOTE_WEIGHT, name: _(`Vote weight`) },
    { key: IdmMappingOsField.PRESENT, name: _(`Present Status`) },
    { key: IdmMappingOsField.COMMENT, name: _(`Comment`) }
];

@Component({
    selector: `os-identity-mapper`,
    templateUrl: `./identity-mapper.component.html`,
    styleUrls: [`./identity-mapper.component.scss`],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatCardModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatCheckboxModule,
        TranslatePipe
    ]
})
export class IdentityMapperComponent {
    public mappingChoices = MappingTypeChoices;

    public mapperForm = new FormGroup({
        id: new FormControl<number | null>(null),
        group_external_ids: new FormControl<string[]>([``]),
        weight: new FormControl<number | null>(null)
    });

    public conditionForm = new FormGroup({
        mapper_id: new FormControl<number | null>(null),
        idm_field: new FormControl<string>(``),
        regex: new FormControl<string>(``)
    });

    public mappingForm = new FormGroup({
        mapper_id: new FormControl<number | null>(null),
        idm_field: new FormControl<string>(``),
        os_field: new FormControl<IdmMappingOsField | null>(null),
        default_value: new FormControl<string>(``),
        allow_update: new FormControl<boolean>(false),
        override_default: new FormControl<boolean>(false)
    });
}

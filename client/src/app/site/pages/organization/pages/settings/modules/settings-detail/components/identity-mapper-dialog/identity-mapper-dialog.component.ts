import { Component, inject, signal } from '@angular/core';
import { applyEach, form, FormField, required } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Id } from '@app/domain/definitions/key-types';
import { IdmMappingOsField } from '@app/domain/models/idm/idm-mapping';
import { IdmConditionRepositoryService } from '@app/gateways/repositories/idm/idm-condition-repository.service';
import { IdmMapperRepositoryService } from '@app/gateways/repositories/idm/idm-mapper-repository.service';
import { IdmMappingRepositoryService } from '@app/gateways/repositories/idm/idm-mapping-repository.service';
import { BaseComponent } from '@app/site/base/base.component';
import { ViewIdmMapper } from '@app/site/pages/organization/view-models/view-idm-mapper';
import { _, TranslatePipe } from '@ngx-translate/core';

interface ConditionFormModel {
    id?: Id;
    idm_field: string;
    regex: string;
}

interface MappingFormModel {
    id?: Id;
    idm_field: string;
    os_field: IdmMappingOsField | null;
    default_value: string;
    allow_update: boolean;
    override_default: boolean;
}

interface IdentityMapperFormModel {
    group_external_ids: string;
    conditions: ConditionFormModel[];
    mappings: MappingFormModel[];
}

const MappingTypeChoices = [
    { key: IdmMappingOsField.STRUCTURE_LEVEL_IDS, name: _(`Structure level`) },
    { key: IdmMappingOsField.NUMBER, name: _(`Participant number`) },
    { key: IdmMappingOsField.VOTE_WEIGHT, name: _(`Vote weight`) },
    { key: IdmMappingOsField.PRESENT, name: _(`Present Status`) },
    { key: IdmMappingOsField.COMMENT, name: _(`Comment`) }
];

@Component({
    selector: `os-identity-mapper-dialog`,
    templateUrl: `./identity-mapper-dialog.component.html`,
    styleUrls: [`./identity-mapper-dialog.component.scss`],
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatSelectModule,
        FormField,
        TranslatePipe
    ]
})
export class IdentityMapperDialogComponent extends BaseComponent {
    public readonly data = inject<ViewIdmMapper | null>(MAT_DIALOG_DATA);
    private readonly dialogRef = inject(MatDialogRef<IdentityMapperDialogComponent, boolean>);
    private readonly mapperRepo = inject(IdmMapperRepositoryService);
    private readonly conditionRepo = inject(IdmConditionRepositoryService);
    private readonly mappingRepo = inject(IdmMappingRepositoryService);

    public readonly mappingChoices = MappingTypeChoices;
    public readonly saving = signal<boolean>(false);

    public readonly mapperModel = signal<IdentityMapperFormModel>(this.createInitialModel());

    public readonly mapperForm = form(this.mapperModel, schemaPath => {
        required(schemaPath.group_external_ids);
        applyEach(schemaPath.conditions, conditionPath => {
            required(conditionPath.idm_field);
            required(conditionPath.regex);
        });
        applyEach(schemaPath.mappings, mappingPath => {
            required(mappingPath.idm_field);
            required(mappingPath.os_field);
        });
    });

    public get isEdit(): boolean {
        return !!this.data?.id;
    }

    public addCondition(): void {
        this.mapperModel.update(model => ({
            ...model,
            conditions: [...model.conditions, { idm_field: ``, regex: `` }]
        }));
    }

    public removeCondition(index: number): void {
        this.mapperModel.update(model => ({
            ...model,
            conditions: model.conditions.filter((_, i) => i !== index)
        }));
    }

    public addMapping(): void {
        this.mapperModel.update(model => ({
            ...model,
            mappings: [
                ...model.mappings,
                {
                    idm_field: ``,
                    os_field: null,
                    default_value: ``,
                    allow_update: false,
                    override_default: false
                }
            ]
        }));
    }

    public removeMapping(index: number): void {
        this.mapperModel.update(model => ({
            ...model,
            mappings: model.mappings.filter((_, i) => i !== index)
        }));
    }

    public async save(): Promise<void> {
        if (this.mapperForm().invalid() || this.saving()) {
            return;
        }
        const model = this.mapperModel();
        const groupExternalIds = model.group_external_ids
            .split(`,`)
            .map(id => id.trim())
            .filter(Boolean);

        if (groupExternalIds.length === 0) {
            return;
        }

        this.saving.set(true);
        try {
            let mapperId: Id;
            if (this.data?.id) {
                mapperId = this.data.id;
                await this.mapperRepo.update({ group_external_ids: groupExternalIds }, mapperId).resolve();
            } else {
                const created = await this.mapperRepo.create({ group_external_ids: groupExternalIds }).resolve();
                const first = created?.[0];
                if (!first) {
                    return;
                }
                mapperId = first.id;
            }

            await this.syncConditions(mapperId, model.conditions);
            await this.syncMappings(mapperId, model.mappings);
            this.dialogRef.close(true);
        } catch (e) {
            this.raiseError(e);
        } finally {
            this.saving.set(false);
        }
    }

    private createInitialModel(): IdentityMapperFormModel {
        return {
            group_external_ids: this.data?.group_external_ids?.join(`, `) ?? ``,
            conditions:
                this.data?.conditions?.map(c => ({
                    id: c.id,
                    idm_field: c.idm_field,
                    regex: c.regex
                })) ?? [],
            mappings:
                this.data?.mappings?.map(m => ({
                    id: m.id,
                    idm_field: m.idm_field,
                    os_field: m.os_field,
                    default_value: m.default_value ?? ``,
                    allow_update: m.allow_update ?? false,
                    override_default: m.override_default ?? false
                })) ?? []
        };
    }

    private async syncConditions(mapperId: Id, conditions: ConditionFormModel[]): Promise<void> {
        const existing = this.data?.conditions ?? [];
        const keptIds = new Set(conditions.map(c => c.id).filter((id): id is Id => id !== undefined));
        const deletedIds = existing.filter(c => !keptIds.has(c.id)).map(c => c.id);

        if (deletedIds.length > 0) {
            await this.conditionRepo.delete(...deletedIds).resolve();
        }

        const toCreate = conditions.filter(c => c.id === undefined);
        if (toCreate.length > 0) {
            await this.conditionRepo
                .create(...toCreate.map(c => ({ mapper_id: mapperId, idm_field: c.idm_field, regex: c.regex })))
                .resolve();
        }

        for (const c of conditions) {
            if (c.id !== undefined) {
                const orig = existing.find(e => e.id === c.id);
                if (!orig || orig.idm_field !== c.idm_field || orig.regex !== c.regex) {
                    await this.conditionRepo.update({ idm_field: c.idm_field, regex: c.regex }, c.id).resolve();
                }
            }
        }
    }

    private async syncMappings(mapperId: Id, mappings: MappingFormModel[]): Promise<void> {
        const existing = this.data?.mappings ?? [];
        const keptIds = new Set(mappings.map(m => m.id).filter((id): id is Id => id !== undefined));
        const deletedIds = existing.filter(m => !keptIds.has(m.id)).map(m => m.id);

        if (deletedIds.length > 0) {
            await this.mappingRepo.delete(...deletedIds).resolve();
        }

        const toCreate = mappings.filter(m => m.id === undefined && m.os_field !== null);
        if (toCreate.length > 0) {
            await this.mappingRepo
                .create(
                    ...toCreate.map(m => ({
                        mapper_id: mapperId,
                        idm_field: m.idm_field,
                        os_field: m.os_field!,
                        default_value: m.default_value || undefined,
                        allow_update: m.allow_update,
                        override_default: m.override_default
                    }))
                )
                .resolve();
        }

        for (const m of mappings) {
            if (m.id !== undefined && m.os_field !== null) {
                const orig = existing.find(e => e.id === m.id);
                if (
                    !orig ||
                    orig.idm_field !== m.idm_field ||
                    orig.os_field !== m.os_field ||
                    (orig.default_value ?? ``) !== m.default_value ||
                    (orig.allow_update ?? false) !== m.allow_update ||
                    (orig.override_default ?? false) !== m.override_default
                ) {
                    await this.mappingRepo
                        .update(
                            {
                                idm_field: m.idm_field,
                                os_field: m.os_field,
                                default_value: m.default_value || undefined,
                                allow_update: m.allow_update,
                                override_default: m.override_default
                            },
                            m.id
                        )
                        .resolve();
                }
            }
        }
    }
}

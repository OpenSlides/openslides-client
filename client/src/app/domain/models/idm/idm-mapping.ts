import { Id } from '../../definitions/key-types';
import { BaseModel } from '../base/base-model';

export enum IdmMappingOsField {
    STRUCTURE_LEVEL_IDS = `structure_level_ids`,
    NUMBER = `number`,
    VOTE_WEIGHT = `vote_weight`,
    PRESENT = `present`,
    COMMENT = `comment`
}

export class IdmMapping extends BaseModel<IdmMapping> {
    public static COLLECTION = `idm_mapping`;

    public idm_field!: string;
    public os_field!: IdmMappingOsField;
    public default_value?: string;
    public allow_update?: boolean;
    public override_default?: boolean;
    public mapper_id!: Id; // idm_mapper/mapping_ids

    public constructor(input?: Partial<IdmMapping>) {
        super(IdmMapping.COLLECTION, input);
    }

    public static readonly REQUESTABLE_FIELDS: (keyof IdmMapping)[] = [
        `id`,
        `idm_field`,
        `os_field`,
        `default_value`,
        `allow_update`,
        `override_default`,
        `mapper_id`
    ];
}

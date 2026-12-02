import { Id } from '../../definitions/key-types';
import { BaseModel } from '../base/base-model';

export class IdmMapper extends BaseModel<IdmMapper> {
    public static COLLECTION = `idm_mapper`;

    public group_external_ids!: string[];
    public weight?: number;
    public organization_id!: Id; // organization/idm_mapper_ids
    public condition_ids!: Id[]; // (idm_condition/mapper_id)[]
    public mapping_ids!: Id[]; // (idm_mapping/mapper_id)[]

    public constructor(input?: Partial<IdmMapper>) {
        super(IdmMapper.COLLECTION, input);
    }

    public static readonly REQUESTABLE_FIELDS: (keyof IdmMapper)[] = [
        `id`,
        `group_external_ids`,
        `weight`,
        `organization_id`,
        `condition_ids`,
        `mapping_ids`
    ];
}

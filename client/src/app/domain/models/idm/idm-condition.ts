import { Id } from '../../definitions/key-types';
import { BaseModel } from '../base/base-model';

export class IdmCondition extends BaseModel<IdmCondition> {
    public static COLLECTION = `idm_condition`;

    public idm_field!: string;
    public regex!: string;
    public mapper_id!: Id; // idm_mapper/condition_ids

    public constructor(input?: Partial<IdmCondition>) {
        super(IdmCondition.COLLECTION, input);
    }

    public static readonly REQUESTABLE_FIELDS: (keyof IdmCondition)[] = [`id`, `idm_field`, `regex`, `mapper_id`];
}

import i18n from "@/i18n";
import {
    DELETION_ERROR_TYPES,
    SCHEDULED_DELETE_STATES,
    ScheduledDeleteStatusEnum,
} from "@/models/scheduledDeletion.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";

const STATE_I18N_KEYS: Record<ScheduledDeleteStatusEnum, string> = {
    [ScheduledDeleteStatusEnum.PENDING]: "scheduledDelete.status.PENDING",
    [ScheduledDeleteStatusEnum.SPS_RUNNING]:
        "scheduledDelete.status.SPS_RUNNING",
    [ScheduledDeleteStatusEnum.RUNNING]: "scheduledDelete.status.RUNNING",
    [ScheduledDeleteStatusEnum.FINISHED]: "scheduledDelete.status.FINISHED",
};

const ERROR_TYPE_I18N_KEYS: Record<
    (typeof DELETION_ERROR_TYPES)[number],
    string
> = {
    UNDEFINED: "scheduledDelete.report.errorType.UNDEFINED",
    SERVER_ERROR: "scheduledDelete.report.errorType.SERVER_ERROR",
    DATABASE_CONSTRAINT_ERROR:
        "scheduledDelete.report.errorType.DATABASE_CONSTRAINT_ERROR",
    DATA_INCONSISTENCY_ERROR:
        "scheduledDelete.report.errorType.DATA_INCONSISTENCY_ERROR",
    EXCLUDED_FROM_DELETION:
        "scheduledDelete.report.errorType.EXCLUDED_FROM_DELETION",
};

export const scheduledDeleteStateLabel = (state: string) =>
    enumValueLabel(SCHEDULED_DELETE_STATES, state, (knownState) =>
        i18n.global.t(STATE_I18N_KEYS[knownState]),
    );

export const deletionErrorTypeLabel = (errorType: string) =>
    enumValueLabel(DELETION_ERROR_TYPES, errorType, (knownErrorType) =>
        i18n.global.t(ERROR_TYPE_I18N_KEYS[knownErrorType]),
    );

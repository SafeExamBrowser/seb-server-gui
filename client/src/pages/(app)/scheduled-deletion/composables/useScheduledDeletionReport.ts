import { computed, reactive, Ref } from "vue";

import { KeyValueItem } from "@/components/widgets/keyValueList/types";
import i18n from "@/i18n";
import { DeletionInfo } from "@/models/scheduledDeletion.ts";
import { useScheduledDeleteReportQuery } from "@/pages/(app)/scheduled-deletion/composables/api/useScheduledDeleteReportQuery.ts";
import { scheduledDeleteStateLabel } from "@/pages/(app)/scheduled-deletion/scheduledDeletionLabels.ts";
import {
    isNotFoundError,
    toAppErrorOrUndefined,
} from "@/services/errors/toAppError.ts";
import {
    formatTimestampToDate,
    formatTimestampToFullDate,
} from "@/utils/timeUtils";

export const useScheduledDeletionReport = (id: string) => {
    const {
        data: scheduledDelete,
        isLoading: loading,
        error: reportQueryError,
    } = useScheduledDeleteReportQuery(computed(() => id));
    const error = computed(() => toAppErrorOrUndefined(reportQueryError.value));

    const reportItems: Ref<KeyValueItem[]> = computed(() => {
        if (scheduledDelete.value) {
            const items: KeyValueItem[] = [
                {
                    key: "name",
                    type: "basic",
                    label: i18n.global.t("scheduledDelete.report.name"),
                    value: {
                        type: "string",
                        value: `Scheduled Deletion ${formatTimestampToDate(scheduledDelete.value.scheduleTime)}`,
                    },
                },
                {
                    key: "state",
                    type: "basic",
                    label: i18n.global.t("scheduledDelete.report.state"),
                    value: {
                        type: "string",
                        value: scheduledDeleteStateLabel(
                            scheduledDelete.value.state,
                        ),
                    },
                },
                {
                    key: "dueTime",
                    type: "basic",
                    label: i18n.global.t("scheduledDelete.report.dueTime"),
                    value: {
                        type: "string",
                        value: formatTimestampToDate(
                            scheduledDelete.value.deleteDueTime,
                        ),
                    },
                },
                {
                    key: "scheduledTime",
                    type: "basic",
                    label: i18n.global.t(
                        "scheduledDelete.report.scheduledTime",
                    ),
                    value: {
                        type: "string",
                        value: formatTimestampToFullDate(
                            scheduledDelete.value.scheduleTime,
                        ),
                    },
                },
            ];

            if (scheduledDelete.value.startTime) {
                items.push({
                    key: "startTime",
                    type: "basic",
                    label: i18n.global.t("scheduledDelete.report.startTime"),
                    value: {
                        type: "string",
                        value: formatTimestampToFullDate(
                            scheduledDelete.value.startTime,
                        ),
                    },
                });
            }

            if (scheduledDelete.value.endTime) {
                items.push({
                    key: "endTime",
                    type: "basic",
                    label: i18n.global.t("scheduledDelete.report.endTime"),
                    value: {
                        type: "string",
                        value: formatTimestampToFullDate(
                            scheduledDelete.value.endTime,
                        ),
                    },
                });
            }

            return items;
        }
        return [];
    });

    const deletionErrors: Ref<DeletionInfo[] | undefined> = computed(() => {
        if (scheduledDelete.value) {
            const infos: DeletionInfo[] = [];
            scheduledDelete.value.examDeletions.forEach((info) => {
                if (info.errorType) {
                    infos.push(info);
                }
            });
            scheduledDelete.value.spsOnlyDeletions.forEach((info) => {
                if (info.errorType) {
                    infos.push(info);
                }
            });
            return infos;
        }
        return undefined;
    });

    const examDeletions: Ref<DeletionInfo[] | undefined> = computed(() => {
        if (scheduledDelete.value) {
            const infos: DeletionInfo[] = [];
            scheduledDelete.value.examDeletions.forEach((info) => {
                if (!info.errorType) {
                    infos.push(info);
                }
            });
            return infos;
        }
        return undefined;
    });

    const spsDeletions: Ref<DeletionInfo[] | undefined> = computed(() => {
        if (scheduledDelete.value) {
            const infos: DeletionInfo[] = [];
            scheduledDelete.value.spsOnlyDeletions.forEach((info) => {
                if (!info.errorType) {
                    infos.push(info);
                }
            });
            return infos;
        }
        return undefined;
    });

    const errors = computed(() => (error.value ? [error.value] : []));

    const notFound = computed(() => isNotFoundError(error.value));

    return {
        report: reactive({
            scheduledDelete,
            reportItems,
            deletionErrors,
            examDeletions,
            spsDeletions,
            loading,
            errors,
            notFound,
        }),
    };
};

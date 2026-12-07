import { computed } from "vue";

import type {
    TableAction,
    TableItem,
} from "@/components/widgets/entity-table/types.ts";
import i18n from "@/i18n";
import { useExportExamLogsMutation } from "@/pages/(app)/analyze/api/useExportExamLogsMutation.ts";
import { notify } from "@/services/notifications/notify.ts";
import { downloadBlob } from "@/utils/downloadUtils.ts";
import * as timeUtils from "@/utils/timeUtils.ts";

export function useAnalyzeTableActions(deps: {
    onShowSPS: (item: TableItem) => void;
}) {
    const { mutateAsync: exportLogs } = useExportExamLogsMutation();

    const handleDownloadSebLogs = async (item: TableItem) => {
        if (typeof item.id !== "number") {
            return;
        }

        try {
            const blob = await exportLogs(item.id);
            downloadBlob(blob, getExamConfigFileName(item));
        } catch (error) {
            notify.serverError(error, {
                titleOverride: i18n.global.t(
                    "examList.errors.downloadSEBLogsFailed",
                ),
            });
        }
    };

    return computed<TableAction[]>(() => [
        {
            key: "showScreenProctoring",
            icon: "mdi-monitor-eye",
            label: i18n.global.t("examList.actions.showSPS"),
            tooltip: i18n.global.t("examList.actions.showSPS"),
            bgcolor: "primary",
            color: "grey",
            onClick: deps.onShowSPS,
            visible: spsEnabled,
        },
        {
            key: "downloadSEBLogs",
            icon: "mdi-download",
            label: i18n.global.t("examList.actions.downloadSEBLogs"),
            tooltip: i18n.global.t("examList.actions.downloadSEBLogs"),
            onClick: handleDownloadSebLogs,
        },
    ]);
}

function getExamConfigFileName(item: TableItem): string {
    if (!item.quizName) {
        return `SEBClientLogs_${timeUtils.getCurrentDateString()}.csv`;
    }

    const examName = String(item.quizName).replaceAll(" ", "_");

    return `SEBClientLogs_${examName}_${timeUtils.getCurrentDateString()}.csv`;
}

function spsEnabled(item: TableItem): boolean {
    return item.screenProctoringEnabled === true;
}

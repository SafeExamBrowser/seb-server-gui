import { computed } from "vue";

import type { TableHeader } from "@/components/widgets/entity-table/types.ts";
import { examCellFormatters } from "@/pages/(app)/exam/composables/useExamTableHeaders.ts";
import { translate } from "@/utils/generalUtils.ts";

const TRANSLATION_PREFIX = "monitoringExams.main";

export function useMonitoringTableHeaders() {
    const headers = computed<TableHeader[]>(() => [
        {
            title: translate(`${TRANSLATION_PREFIX}.tableHeaderName`),
            key: "quizName",
            sortable: true,
        },
        {
            title: translate(`${TRANSLATION_PREFIX}.tableHeaderStart`),
            key: "quizStartTime",
            sortable: true,
        },
        {
            title: translate(`${TRANSLATION_PREFIX}.tableHeaderEnd`),
            key: "quizEndTime",
            sortable: true,
        },
        {
            title: translate(`${TRANSLATION_PREFIX}.tableHeaderType`),
            key: "type",
            width: "8%",
            sortable: true,
        },
        {
            title: translate(`${TRANSLATION_PREFIX}.tableHeaderStatus`),
            key: "status",
            width: "8%",
            sortable: true,
        },
    ]);

    return { headers, cellFormatters: examCellFormatters };
}

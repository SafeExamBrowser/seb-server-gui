import { computed } from "vue";

import type {
    CellFormatter,
    TableHeader,
} from "@/components/widgets/entity-table/types.ts";
import { EXAM_STATUS_VALUES, EXAM_TYPE_VALUES } from "@/models/exam.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import { translate } from "@/utils/generalUtils.ts";
import {
    formatDateToReadableDateTime,
    formatIsoToReadableDateTime,
} from "@/utils/timeUtils.ts";

const TRANSLATION_PREFIX = "examList.main";

const formatExamTime: CellFormatter = (value) => {
    if (value instanceof Date) {
        return formatDateToReadableDateTime(value);
    }
    // the analyze list still reads the legacy model, with the wire's ISO string
    return value ? formatIsoToReadableDateTime(String(value)) : "";
};

export function useExamTableHeaders() {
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

    const cellFormatters: Record<string, CellFormatter> = {
        quizStartTime: formatExamTime,
        quizEndTime: formatExamTime,
        type: (value) =>
            value
                ? enumValueLabel(EXAM_TYPE_VALUES, String(value), translate)
                : "",
        status: (value) =>
            value
                ? enumValueLabel(EXAM_STATUS_VALUES, String(value), translate)
                : "",
    };

    return { headers, cellFormatters };
}

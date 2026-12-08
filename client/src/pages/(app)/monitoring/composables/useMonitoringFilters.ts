import { computed } from "vue";

import type { FilterSectionDef } from "@/components/widgets/filters/filterTypes.ts";
import { EXAM_STATUS } from "@/models/exam.ts";
import { EXAM_TYPE_OPTIONS } from "@/pages/(app)/exam/composables/useExamFilters.ts";
import { translate } from "@/utils/generalUtils.ts";
import { getExamStatusFilterColor } from "@/utils/generalUtils.ts";

export const TYPE_FILTER_KEY = "type";
export const MONITORING_STATUS_FILTER_KEY = "status";

export function useMonitoringFilters() {
    return computed<FilterSectionDef[]>(() => [
        {
            key: MONITORING_STATUS_FILTER_KEY,
            title: translate("monitoringExams.info.examState"),
            options: [
                {
                    value: EXAM_STATUS.RUNNING,
                    label: translate(EXAM_STATUS.RUNNING),
                    color: getExamStatusFilterColor(EXAM_STATUS.RUNNING),
                },
                {
                    value: EXAM_STATUS.TEST_RUN,
                    label: translate(EXAM_STATUS.TEST_RUN),
                    color: getExamStatusFilterColor(EXAM_STATUS.TEST_RUN),
                },
            ],
        },
        {
            key: TYPE_FILTER_KEY,
            multiple: true,
            title: translate("monitoringExams.info.examType"),
            options: EXAM_TYPE_OPTIONS,
        },
    ]);
}

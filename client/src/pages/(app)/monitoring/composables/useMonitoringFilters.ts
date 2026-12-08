import { computed } from "vue";

import type { FilterSectionDef } from "@/components/widgets/filters/filterTypes.ts";
import { EXAM_STATUS, EXAM_TYPE } from "@/models/exam.ts";
import { translate } from "@/utils/generalUtils.ts";
import { getExamStatusFilterColor } from "@/utils/generalUtils.ts";

export const TYPE_FILTER_KEY = "type";
export const MONITORING_STATUS_FILTER_KEY = "status";

const TRANSLATION_PREFIX = "monitoringExams.info";

export function useMonitoringFilters() {
    return computed<FilterSectionDef[]>(() => [
        {
            key: MONITORING_STATUS_FILTER_KEY,
            title: translate(`${TRANSLATION_PREFIX}.examState`),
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
            title: translate(`${TRANSLATION_PREFIX}.examType`),
            options: [
                {
                    value: EXAM_TYPE.BYOD,
                    label: translate(EXAM_TYPE.BYOD),
                },
                {
                    value: EXAM_TYPE.MANAGED,
                    label: translate(EXAM_TYPE.MANAGED),
                },
                {
                    value: EXAM_TYPE.VDI,
                    label: translate(EXAM_TYPE.VDI),
                },
                {
                    value: EXAM_TYPE.UNDEFINED,
                    label: translate(EXAM_TYPE.UNDEFINED),
                },
            ],
        },
    ]);
}

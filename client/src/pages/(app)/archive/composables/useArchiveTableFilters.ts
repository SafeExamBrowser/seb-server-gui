import { computed } from "vue";

import type { FilterSectionDef } from "@/components/widgets/filters/filterTypes.ts";
import { EXAM_STATUS } from "@/models/exam.ts";
import {
    EXAM_STATUS_FILTER_KEY,
    EXAM_TYPE_OPTIONS,
    TRANSLATION_PREFIX,
    TYPE_FILTER_KEY,
} from "@/pages/(app)/exam/composables/useExamFilters";
import { translate } from "@/utils/generalUtils.ts";
import { getExamStatusFilterColor } from "@/utils/generalUtils.ts";

export function useArchiveTableFilters() {
    return computed<FilterSectionDef[]>(() => [
        {
            key: EXAM_STATUS_FILTER_KEY,
            title: translate(`${TRANSLATION_PREFIX}.examState`),
            options: [
                {
                    value: EXAM_STATUS.RUNNING,
                    label: translate(EXAM_STATUS.RUNNING),
                    color: getExamStatusFilterColor(EXAM_STATUS.RUNNING),
                },
                {
                    value: EXAM_STATUS.FINISHED,
                    label: translate(EXAM_STATUS.FINISHED),
                    color: getExamStatusFilterColor(EXAM_STATUS.FINISHED),
                },
                {
                    value: EXAM_STATUS.ARCHIVED,
                    label: translate(EXAM_STATUS.ARCHIVED),
                    color: getExamStatusFilterColor(EXAM_STATUS.ARCHIVED),
                },
            ],
        },
        {
            key: TYPE_FILTER_KEY,
            title: translate(`${TRANSLATION_PREFIX}.examType`),
            options: EXAM_TYPE_OPTIONS,
            multiple: true,
        },
    ]);
}

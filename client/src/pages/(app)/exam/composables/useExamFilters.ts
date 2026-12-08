import { computed } from "vue";

import type {
    FilterOption,
    FilterSectionDef,
} from "@/components/widgets/filters/filterTypes.ts";
import { EXAM_STATUS, EXAM_TYPE } from "@/models/exam.ts";
import { translate } from "@/utils/generalUtils.ts";
import { getExamStatusFilterColor } from "@/utils/generalUtils.ts";

export const TRANSLATION_PREFIX = "examList.info";
export const TYPE_FILTER_KEY = "type";
export const EXAM_STATUS_FILTER_KEY = "status";
export const EXAM_TYPE_OPTIONS: FilterOption[] = [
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
];

export function useExamFilters() {
    return computed<FilterSectionDef[]>(() => [
        {
            key: EXAM_STATUS_FILTER_KEY,
            title: translate(`${TRANSLATION_PREFIX}.examState`),
            multiple: true,
            options: [
                {
                    value: EXAM_STATUS.UP_COMING,
                    label: translate(EXAM_STATUS.UP_COMING),
                    color: getExamStatusFilterColor(EXAM_STATUS.UP_COMING),
                },
                {
                    value: EXAM_STATUS.TEST_RUN,
                    label: translate(EXAM_STATUS.TEST_RUN),
                    color: getExamStatusFilterColor(EXAM_STATUS.TEST_RUN),
                },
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

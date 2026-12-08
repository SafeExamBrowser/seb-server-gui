import { computed } from "vue";

import type { FilterSectionDef } from "@/components/widgets/filters/filterTypes.ts";
import i18n from "@/i18n";
import { EXAM_TEMPLATE_EXAM_TYPES } from "@/models/examTemplate.ts";

export const EXAM_TYPE_FILTER_KEY = "examType";

export const useExamTemplateFilters = () => {
    return computed<FilterSectionDef[]>(() => [
        {
            key: EXAM_TYPE_FILTER_KEY,
            title: i18n.global.t("examTemplateList.info.examType"),
            options: EXAM_TEMPLATE_EXAM_TYPES.map((value) => ({
                value,
                label: i18n.global.t(value),
            })),
        },
    ]);
};

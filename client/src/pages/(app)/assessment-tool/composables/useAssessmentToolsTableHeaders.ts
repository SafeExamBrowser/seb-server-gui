import { computed } from "vue";

import type {
    CellFormatter,
    TableHeader,
} from "@/components/widgets/entity-table/types.ts";
import { LMS_TYPES } from "@/models/assessmentTool.ts";
import { ASSESSMENT_TOOL_COLUMN } from "@/pages/(app)/assessment-tool/assessmentToolListConfig.ts";
import { LMS_TYPE_LABEL_I18N_KEYS } from "@/pages/(app)/assessment-tool/composables/useAssessmentToolFormFields.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import { translate } from "@/utils/generalUtils.ts";

export function useAssessmentToolsTableHeaders() {
    const headers = computed<TableHeader[]>(() => [
        {
            title: translate(
                "assessmentToolConnections.list.tableHeaders.name",
            ),
            key: ASSESSMENT_TOOL_COLUMN.name,
            width: "20%",
            sortable: true,
        },
        {
            title: translate(
                "assessmentToolConnections.list.tableHeaders.type",
            ),
            key: ASSESSMENT_TOOL_COLUMN.lmsType,
            width: "20%",
            sortable: false,
        },
        {
            title: translate(
                "assessmentToolConnections.list.tableHeaders.status",
            ),
            key: ASSESSMENT_TOOL_COLUMN.active,
            width: "15%",
            sortable: false,
        },
    ]);

    const cellFormatters: Record<string, CellFormatter> = {
        [ASSESSMENT_TOOL_COLUMN.lmsType]: (value) =>
            value
                ? enumValueLabel(LMS_TYPES, String(value), (lmsType) =>
                      translate(LMS_TYPE_LABEL_I18N_KEYS[lmsType]),
                  )
                : "",
    };

    return { headers, cellFormatters };
}

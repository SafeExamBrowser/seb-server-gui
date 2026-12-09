import { computed, type Ref } from "vue";

import { KeyValueItem } from "@/components/widgets/keyValueList/types.ts";
import { useConfigurationNodeQuery } from "@/composables/useConfigurationNodeQuery.ts";
import i18n from "@/i18n";
import type { Exam } from "@/models/exam.ts";
import type { ExamConfigurationMap } from "@/models/examConfigurationMap.ts";
import type { Readable } from "@/models/invalidValue.ts";
import { GUIAction } from "@/services/ability.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { formatDateToReadableDateTime } from "@/utils/timeUtils.ts";

import { useExamActionAccess } from "./useExamActionAccess.ts";

export const useSebSettings = (
    exam: Readonly<Ref<Readable<Exam> | undefined>>,
    configMapping: Readonly<Ref<ExamConfigurationMap | undefined>>,
) => {
    const fullAccess = useExamActionAccess(
        exam,
        GUIAction.EDIT_FULL_SEB_SETTINGS,
    );
    const restrictedAccess = useExamActionAccess(
        exam,
        GUIAction.EDIT_RESTRICTED_SEB_SETTINGS,
    );
    const editHidden = computed(
        () => fullAccess.hidden.value && restrictedAccess.hidden.value,
    );
    const editDisabled = computed(
        () => fullAccess.disabled.value && restrictedAccess.disabled.value,
    );

    // The exam config mapping carries no timestamps itself, but it points to the configuration node
    // that holds the "last modified" information. Keyed by the node id, so reassigning the mapping
    // after saving the encryption password doesn't fetch again.
    const {
        data: configNode,
        isLoading: lastModifiedLoading,
        error: configNodeError,
        refetch: refetchConfigNode,
    } = useConfigurationNodeQuery(
        computed(() => configMapping.value?.configurationNodeId),
    );
    const error = computed(() => toAppErrorOrUndefined(configNodeError.value));

    const lastModifiedItems = computed<KeyValueItem[]>(() => {
        const node = configNode.value;

        if (!node?.lastUpdateUserName || !node.lastUpdateTime) {
            return [];
        }

        return [
            {
                key: "lastModified",
                type: "basic",
                label: i18n.global.t("examDetail.boxes.lastModifiedBy"),
                value: {
                    type: "string",
                    value: `${node.lastUpdateUserName} - ${formatDateToReadableDateTime(node.lastUpdateTime)}`,
                },
            },
        ];
    });

    const reloadConfigNode = async () => {
        if (configMapping.value) {
            await refetchConfigNode();
        }
    };

    return {
        editHidden,
        editDisabled,
        configNode,
        lastModifiedItems,
        lastModifiedLoading,
        error,

        reloadConfigNode,
    };
};

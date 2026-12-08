import { computed, Ref } from "vue";

import { CLIENT_GROUP_FIELD } from "@/components/widgets/clientGroupsTable/clientGroupsTableConfig.ts";
import { ClientGroupTransient } from "@/components/widgets/clientGroupsTable/types.ts";
import { FormField } from "@/components/widgets/formBuilder/types.ts";
import i18n from "@/i18n";
import { CLIENT_OS_VALUES } from "@/models/clientGroup.ts";
import { CLIENT_OS_LABEL_I18N_KEYS } from "@/utils/clientGroup.ts";

export const useFormFieldsTypeClientOS = (
    clientGroup: Ref<ClientGroupTransient>,
): FormField[] => {
    const clientOS = computed<ClientGroupTransient["clientOS"]>({
        get: (): ClientGroupTransient["clientOS"] => clientGroup.value.clientOS,
        set: (value: ClientGroupTransient["clientOS"]) => {
            clientGroup.value = {
                ...clientGroup.value,
                clientOS: value,
            };
        },
    });

    return [
        {
            type: "select" as const,
            name: CLIENT_GROUP_FIELD.clientOS,
            model: clientOS,
            options: CLIENT_OS_VALUES.map((value) => ({
                value,
                text: i18n.global.t(CLIENT_OS_LABEL_I18N_KEYS[value]),
            })),
            label: i18n.global.t("clientGroups.fields.clientOS.label"),
            placeholder: i18n.global.t(
                "clientGroups.fields.clientOS.placeholder",
            ),
            required: true,
        },
    ];
};

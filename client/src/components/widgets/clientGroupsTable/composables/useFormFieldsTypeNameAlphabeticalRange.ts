import { computed, Ref } from "vue";

import { CLIENT_GROUP_FIELD } from "@/components/widgets/clientGroupsTable/clientGroupsTableConfig.ts";
import {
    ClientGroupTransient,
    RuleAliases,
} from "@/components/widgets/clientGroupsTable/types.ts";
import { FormField } from "@/components/widgets/formBuilder/types.ts";
import i18n from "@/i18n";

export const useFormFieldsTypeNameAlphabeticalRange = (
    clientGroup: Ref<ClientGroupTransient>,
    rules: RuleAliases,
): FormField[] => {
    const nameRangeStartLetter = computed<string>({
        get: (): string => clientGroup.value.nameRangeStartLetter || "",
        set: (value: string) => {
            clientGroup.value = {
                ...clientGroup.value,
                nameRangeStartLetter: value,
            };
        },
    });

    const nameRangeEndLetter = computed<string>({
        get: (): string => clientGroup.value.nameRangeEndLetter || "",
        set: (value: string) => {
            clientGroup.value = {
                ...clientGroup.value,
                nameRangeEndLetter: value,
            };
        },
    });

    return [
        {
            type: "text" as const,
            name: CLIENT_GROUP_FIELD.nameRangeStartLetter,
            model: nameRangeStartLetter,
            label: i18n.global.t(
                "clientGroups.fields.nameRangeStartLetter.label",
            ),
            placeholder: i18n.global.t(
                "clientGroups.fields.nameRangeStartLetter.placeholder",
            ),
            required: true,
            rules: [
                rules.maxLength(255),
                rules.alphabeticalBefore(nameRangeEndLetter.value),
            ],
            validationDependsOn: ["nameRangeEndLetter"],
        },
        {
            type: "text" as const,
            name: CLIENT_GROUP_FIELD.nameRangeEndLetter,
            model: nameRangeEndLetter,
            label: i18n.global.t(
                "clientGroups.fields.nameRangeEndLetter.label",
            ),
            placeholder: i18n.global.t(
                "clientGroups.fields.nameRangeEndLetter.placeholder",
            ),
            required: true,
            rules: [
                rules.maxLength(255),
                rules.alphabeticalAfter(nameRangeStartLetter.value),
            ],
            validationDependsOn: ["nameRangeStartLetter"],
        },
    ];
};

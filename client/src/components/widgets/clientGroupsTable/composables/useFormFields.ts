import { Ref } from "vue";

import {
    ClientGroupTransient,
    RuleAliases,
} from "@/components/widgets/clientGroupsTable/types.ts";
import { FormField } from "@/components/widgets/formBuilder/types.ts";
import { ClientGroupExisting } from "@/models/clientGroup.ts";

import { useFormFieldsBasic } from "./useFormFieldsBasic.ts";
import { useFormFieldsScreenProctoring } from "./useFormFieldsScreenProctoring.ts";
import { useFormFieldsTypeClientOS } from "./useFormFieldsTypeClientOS.ts";
import { useFormFieldsTypeIPRange } from "./useFormFieldsTypeIPRange.ts";
import { useFormFieldsTypeNameAlphabeticalRange } from "./useFormFieldsTypeNameAlphabeticalRange.ts";

export const useFormFields = (
    groups: Ref<ClientGroupExisting[]>,
    screenProctoringAllowedForGroups: Ref<boolean>,
    rules: RuleAliases,
) => {
    const getFormFields = (
        clientGroup: Ref<ClientGroupTransient>,
    ): FormField[] =>
        [
            useFormFieldsBasic(clientGroup, rules, groups),
            clientGroup.value.type === "IP_V4_RANGE"
                ? useFormFieldsTypeIPRange(clientGroup, rules)
                : [],
            clientGroup.value.type === "CLIENT_OS"
                ? useFormFieldsTypeClientOS(clientGroup)
                : [],
            clientGroup.value.type === "NAME_ALPHABETICAL_RANGE"
                ? useFormFieldsTypeNameAlphabeticalRange(clientGroup, rules)
                : [],
            useFormFieldsScreenProctoring(
                clientGroup,
                screenProctoringAllowedForGroups,
            ),
        ].flat();

    return {
        getFormFields,
    };
};

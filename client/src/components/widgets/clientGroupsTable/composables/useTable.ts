import { computed, Ref } from "vue";

import { clientGroupsTableConfig } from "@/components/widgets/clientGroupsTable/clientGroupsTableConfig.ts";
import {
    ClientGroupForTable,
    ClientGroupsTableDeps,
    ClientGroupTransient,
    clientGroupTransientToClientGroup,
    clientGroupTransientToClientGroupExisting,
    isFallbackGroup,
    RuleAliases,
} from "@/components/widgets/clientGroupsTable/types.ts";
import { CrudTableConfig } from "@/components/widgets/crudTable/types.ts";
import i18n from "@/i18n";
import { isReadOnlyClientGroup } from "@/models/clientGroup.ts";
import { getScreenProctoringFallbackGroup } from "@/utils/clientGroup.ts";

import { useFormFields } from "./useFormFields.ts";

export const useTable = (
    deps: ClientGroupsTableDeps,
    screenProctoringAllowedForGroups: Ref<boolean>,
    rules: RuleAliases,
): CrudTableConfig<ClientGroupForTable, ClientGroupTransient> => {
    const { getFormFields } = useFormFields(
        deps.clientGroups,
        screenProctoringAllowedForGroups,
        rules,
    );

    const headers = [
        {
            title: i18n.global.t("clientGroups.fields.name.label"),
            value: "name",
            width: "30%",
        },
        {
            title: i18n.global.t("clientGroups.fields.type.label"),
            value: "type",
            width: "30%",
        },
        deps.screenProctoring.enabled.value
            ? {
                  title: i18n.global.t(
                      "clientGroups.fields.screenProctoringEnabled.label",
                  ),
                  value: "screenProctoringEnabled",
                  width: "30%",
              }
            : undefined,
        {
            title: i18n.global.t("clientGroups.fields.actions.label"),
            value: "actions",
            align: "end" as const,
            width: "10%",
        },
    ].filter((header) => header !== undefined);

    const fallbackGroup = computed(() =>
        getScreenProctoringFallbackGroup({
            enabled: deps.screenProctoring.enabled.value,
            collectingStrategy: deps.screenProctoring.collectionStrategy.value,
            collectingGroupName: deps.screenProctoring.fallbackGroupName?.value,
        }),
    );

    const items = computed<ClientGroupForTable[]>(() =>
        [...deps.clientGroups.value, fallbackGroup.value].filter(
            (item) => item !== undefined,
        ),
    );

    const createItem = async (item: ClientGroupTransient) => {
        await deps.createItem(clientGroupTransientToClientGroup(item));
    };

    const updateItem = async (item: ClientGroupTransient) => {
        await deps.updateItem(clientGroupTransientToClientGroupExisting(item));
    };

    const deleteItem = async (item: ClientGroupForTable) => {
        if (isFallbackGroup(item)) {
            throw new Error("Fallback group cannot be deleted!");
        }
        if (isReadOnlyClientGroup(item)) {
            throw new Error("Read-only group cannot be deleted!");
        }

        await deps.deleteItem(item);
    };

    const getExistingItem = (
        item: ClientGroupForTable,
    ): ClientGroupTransient => {
        if (isFallbackGroup(item)) {
            throw new Error("Fallback group cannot be edited!");
        }
        if (isReadOnlyClientGroup(item)) {
            throw new Error("Read-only group cannot be edited!");
        }

        return {
            ...item,
        };
    };

    const hasActions = (item: ClientGroupForTable) =>
        !isFallbackGroup(item) && !isReadOnlyClientGroup(item);

    return {
        name: clientGroupsTableConfig.testIdBase,
        title: i18n.global.t("clientGroups.entityNamePlural"),
        headers,
        access: deps.access,
        items: items,
        getFormFields,
        hasActions,
        createConfig: {
            title: i18n.global.t("clientGroups.addDialogTitle"),
            allowed: true,
            getItem: () => ({
                screenProctoringEnabled: screenProctoringAllowedForGroups.value,
            }),
            createItem,
        },
        updateConfig: {
            title: i18n.global.t("clientGroups.editDialogTitle"),
            getItem: getExistingItem,
            updateItem,
        },
        deleteConfig: {
            deleteItem,
            confirm: deps.confirmDelete
                ? {
                      title: i18n.global.t("clientGroups.deleteDialog.title"),
                      text: i18n.global.t("clientGroups.deleteDialog.text"),
                      confirmLabel: i18n.global.t(
                          "clientGroups.deleteDialog.action",
                      ),
                      getDetailText: (item: ClientGroupForTable) => item.name,
                  }
                : undefined,
        },
    };
};

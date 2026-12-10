<template>
    <CrudTable :config="tableConfig" :heading-level="headingLevel">
        <template #item.type="{ item }">
            {{ getTranslatedType(item) }}
        </template>
        <template #item.screenProctoringEnabled="{ item }">
            <FieldScreenProctoringEnabled
                :item="item"
                :show="showScreenProctoring(item)"
                :data-testid="`${clientGroupsTableConfig.testIdBase}-screen-proctoring`"
            />
        </template>
    </CrudTable>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRules } from "vuetify";

import { clientGroupsTableConfig } from "@/components/widgets/clientGroupsTable/clientGroupsTableConfig.ts";
import FieldScreenProctoringEnabled from "@/components/widgets/clientGroupsTable/components/FieldScreenProctoringEnabled.vue";
import { useTable } from "@/components/widgets/clientGroupsTable/composables/useTable.ts";
import {
    ClientGroupForTable,
    ClientGroupsTableDeps,
    isFallbackGroup,
    isScreenProctoringAllowedForGroups,
    TYPE_LABEL_I18N_KEYS,
} from "@/components/widgets/clientGroupsTable/types.ts";
import CrudTable from "@/components/widgets/crudTable/CrudTable.vue";
import type { HeadingLevel } from "@/components/widgets/types";
import {
    CLIENT_GROUP_TYPES,
    isReadOnlyClientGroup,
} from "@/models/clientGroup.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";

const { deps, headingLevel = undefined } = defineProps<{
    deps: ClientGroupsTableDeps;
    headingLevel?: HeadingLevel;
}>();

const { t } = useI18n();
const rules = useRules();

const screenProctoringAllowedForGroups = computed<boolean>(() =>
    isScreenProctoringAllowedForGroups(
        deps.screenProctoring.enabled.value,
        deps.screenProctoring.collectionStrategy.value,
    ),
);

const tableConfig = computed(() =>
    useTable(deps, screenProctoringAllowedForGroups, rules),
);

const getTranslatedType = (item: ClientGroupForTable) => {
    if (isReadOnlyClientGroup(item)) {
        return enumValueLabel(CLIENT_GROUP_TYPES, item.type, (known) =>
            t(TYPE_LABEL_I18N_KEYS[known]),
        );
    }
    return t(TYPE_LABEL_I18N_KEYS[item.type]);
};

const showScreenProctoring = (item: ClientGroupForTable) =>
    screenProctoringAllowedForGroups.value || isFallbackGroup(item);
</script>

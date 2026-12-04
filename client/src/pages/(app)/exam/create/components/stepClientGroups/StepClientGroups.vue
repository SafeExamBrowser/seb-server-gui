<template>
    <StepItem
        :title="$t('createExam.steps.clientGroups.title')"
        :subtitle="$t('createExam.steps.clientGroups.subtitle')"
        :manual-scroll-management="true"
    >
        <v-alert
            v-if="availableGroups.length === 0"
            type="info"
            variant="tonal"
            :text="$t('createExam.steps.clientGroups.noGroupsAvailable')"
        />
        <template v-else>
            <v-text-field
                v-model="searchTerm"
                :placeholder="$t('createExam.steps.clientGroups.search')"
                append-inner-icon="mdi-magnify"
                class="mb-3"
                density="compact"
                hide-details
                variant="outlined"
            />
            <v-list
                class="bg-transparent pa-0 d-flex flex-column ga-2"
                data-testid="create-exam-client-groups"
                select-strategy="classic"
            >
                <v-list-item
                    v-for="group in filteredGroups"
                    :key="group.id ?? group.name"
                    :active="isSelected(group)"
                    class="border rounded-lg pa-3"
                    @click="toggleGroup(group)"
                >
                    <template #prepend>
                        <v-checkbox-btn
                            :model-value="isSelected(group)"
                            tabindex="-1"
                        />
                    </template>
                    <v-list-item-title class="font-weight-medium">
                        {{ group.name }}
                    </v-list-item-title>
                    <v-list-item-subtitle>
                        {{ $t(group.type) }}{{ groupDetail(group) }}
                    </v-list-item-subtitle>
                    <template #append>
                        <v-chip
                            v-if="isScreenProctoringGroup(group)"
                            color="primary"
                            size="small"
                            variant="tonal"
                        >
                            {{
                                $t(
                                    "createExam.steps.clientGroups.screenProctoring",
                                )
                            }}
                        </v-chip>
                    </template>
                </v-list-item>
                <v-list-item
                    v-if="fallbackGroup !== undefined"
                    active
                    class="border rounded-lg pa-3"
                >
                    <template #prepend>
                        <v-checkbox-btn
                            disabled
                            :model-value="true"
                            tabindex="-1"
                        />
                    </template>
                    <v-list-item-title class="font-weight-medium">
                        {{ fallbackGroup.name }}
                    </v-list-item-title>
                    <v-list-item-subtitle>
                        {{
                            $t(
                                FALLBACK_GROUP_TYPE_LABEL_I18N_KEYS[
                                    fallbackGroup.type
                                ],
                            )
                        }}
                    </v-list-item-subtitle>
                    <template #append>
                        <v-chip color="primary" size="small" variant="tonal">
                            {{
                                $t(
                                    "createExam.steps.clientGroups.screenProctoring",
                                )
                            }}
                        </v-chip>
                    </template>
                </v-list-item>
            </v-list>
        </template>
    </StepItem>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from "vue";
import {
    VAlert,
    VCheckboxBtn,
    VChip,
    VList,
    VListItem,
    VListItemSubtitle,
    VListItemTitle,
    VTextField,
} from "vuetify/components";

import StepItem from "@/components/widgets/stepItem/StepItem.vue";
import { ClientGroup } from "@/models/seb-server/clientGroup.ts";
import { useStepExamTemplateStore } from "@/pages/(app)/exam/create/components/stepExamTemplate/composables/store/useStepExamTemplateStore.ts";
import {
    FALLBACK_GROUP_TYPE_LABEL_I18N_KEYS,
    getScreenProctoringFallbackGroupForTemplate,
} from "@/utils/clientGroup.ts";
import { createNumberIdList } from "@/utils/generalUtils.ts";

import { useExamTemplateScreenProctoring } from "./composables/api/useExamTemplateScreenProctoring.ts";
import { useStepClientGroupsStore } from "./composables/store/useStepClientGroupsStore.ts";

const examTemplateStore = useStepExamTemplateStore();
const store = useStepClientGroupsStore();

const searchTerm = ref("");

const availableGroups = computed<ClientGroup[]>(
    () => examTemplateStore.selectedExamTemplate?.CLIENT_GROUP_TEMPLATES ?? [],
);

const filteredGroups = computed<ClientGroup[]>(() => {
    const term = searchTerm.value.trim().toLowerCase();
    if (term === "") {
        return availableGroups.value;
    }
    return availableGroups.value.filter((group) =>
        group.name.toLowerCase().includes(term),
    );
});

const fallbackGroup = computed(() =>
    getScreenProctoringFallbackGroupForTemplate(
        examTemplateStore.selectedExamTemplate?.EXAM_ATTRIBUTES,
    ),
);

const { data: screenProctoring, fetch: fetchScreenProctoring } =
    useExamTemplateScreenProctoring();

watchEffect(() => {
    const templateId = examTemplateStore.selectedExamTemplate?.id;
    if (templateId !== undefined) {
        fetchScreenProctoring(templateId);
    }
});

const screenProctoringGroupIds = computed(
    () =>
        new Set(
            createNumberIdList(screenProctoring.value?.spsSEBGroupsSelection),
        ),
);

const isScreenProctoringGroup = (group: ClientGroup) =>
    group.id !== undefined && screenProctoringGroupIds.value.has(group.id);

const isSelected = (group: ClientGroup) =>
    store.selectedClientGroups.some(
        (selected) => selected.id === group.id && selected.name === group.name,
    );

const toggleGroup = (group: ClientGroup) => {
    const index = store.selectedClientGroups.findIndex(
        (selected) => selected.id === group.id && selected.name === group.name,
    );
    if (index === -1) {
        store.selectedClientGroups.push(group);
        return;
    }
    store.selectedClientGroups.splice(index, 1);
};

const groupDetail = (group: ClientGroup): string => {
    if (
        group.type === "IP_V4_RANGE" &&
        group.ipRangeStart &&
        group.ipRangeEnd
    ) {
        return ` — ${group.ipRangeStart} – ${group.ipRangeEnd}`;
    }
    if (group.type === "CLIENT_OS" && group.clientOS) {
        return ` — ${group.clientOS}`;
    }
    if (
        group.type === "NAME_ALPHABETICAL_RANGE" &&
        group.nameRangeStartLetter &&
        group.nameRangeEndLetter
    ) {
        return ` — ${group.nameRangeStartLetter} – ${group.nameRangeEndLetter}`;
    }
    return "";
};
</script>

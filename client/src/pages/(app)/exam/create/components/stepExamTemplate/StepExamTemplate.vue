<template>
    <StepItem
        :title="$t('createExam.steps.examTemplate.title')"
        :subtitle="$t('createExam.steps.examTemplate.subtitle')"
        :manual-scroll-management="true"
    >
        <LoadingFallbackComponent :loading="loading" :errors="errors">
            <v-list
                class="bg-transparent pa-0 d-flex flex-column ga-3"
                lines="two"
            >
                <v-list-item
                    v-for="template in examTemplates?.content ?? []"
                    :key="template.id"
                    :active="store.selectedExamTemplate?.id === template.id"
                    :disabled="unknownExamTypeOf(template) !== undefined"
                    class="border rounded-lg pa-4"
                    rounded
                    @click="handleSelect(template)"
                >
                    <template #prepend>
                        <v-icon class="mr-3" color="primary">
                            mdi-clipboard-text-outline
                        </v-icon>
                    </template>
                    <v-list-item-title class="font-weight-medium">
                        {{ template.name }}
                    </v-list-item-title>
                    <v-list-item-subtitle
                        v-if="unknownExamTypeOf(template) !== undefined"
                        class="text-warning"
                    >
                        {{
                            $t(
                                "createExam.steps.examTemplate.unknownExamType",
                                { value: unknownExamTypeOf(template) },
                            )
                        }}
                    </v-list-item-subtitle>
                    <v-list-item-subtitle v-else class="text-medium-emphasis">
                        {{
                            template.description ||
                            $t("createExam.steps.examTemplate.noDescription")
                        }}
                    </v-list-item-subtitle>
                    <template #append>
                        <v-btn
                            :aria-label="
                                $t('createExam.steps.examTemplate.openInfo')
                            "
                            color="grey-darken-1"
                            density="comfortable"
                            icon="mdi-information"
                            variant="text"
                            @click.stop="openInfoDialog(template)"
                        />
                    </template>
                </v-list-item>
            </v-list>
        </LoadingFallbackComponent>

        <v-dialog
            v-model="infoDialogOpen"
            max-width="600"
            :aria-labelledby="infoDialogTitleId"
        >
            <ExamTemplateDialog
                :title-id="infoDialogTitleId"
                :exam-template="infoDialogTemplate"
                @close-exam-template-dialog="infoDialogOpen = false"
            />
        </v-dialog>
    </StepItem>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import {
    VBtn,
    VDialog,
    VIcon,
    VList,
    VListItem,
    VListItemSubtitle,
    VListItemTitle,
} from "vuetify/components";

import ExamTemplateDialog from "@/components/widgets/ExamTemplateDialog.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import StepItem from "@/components/widgets/stepItem/StepItem.vue";
import { useSupervisors } from "@/composables/useSupervisors.ts";
import { isHandledClientGroup } from "@/models/clientGroup.ts";
import { unknownEnumValue } from "@/models/codecs.ts";
import {
    EXAM_TEMPLATE_EXAM_TYPES,
    ExamTemplateSelection,
} from "@/models/examTemplate.ts";
import { useStepClientGroupsStore } from "@/pages/(app)/exam/create/components/stepClientGroups/composables/store/useStepClientGroupsStore.ts";
import { useStepQuitPasswordStore } from "@/pages/(app)/exam/create/components/stepQuitPassword/composables/store/useStepQuitPasswordStore.ts";
import { useStepSupervisorsStore } from "@/pages/(app)/exam/create/components/stepSupervisors/composables/store/useStepSupervisorsStore.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

import { useExamTemplateDetail } from "./composables/api/useExamTemplateDetail.ts";
import { useExamTemplates } from "./composables/api/useExamTemplates.ts";
import { useStepExamTemplateStore } from "./composables/store/useStepExamTemplateStore.ts";

const infoDialogOpen = ref(false);
const infoDialogTitleId = useId();
const infoDialogTemplate = ref<ExamTemplateSelection | null>(null);

const openInfoDialog = (template: ExamTemplateSelection) => {
    infoDialogTemplate.value = template;
    infoDialogOpen.value = true;
};

const store = useStepExamTemplateStore();
const stepSupervisorsStore = useStepSupervisorsStore();
const stepClientGroupsStore = useStepClientGroupsStore();
const stepQuitPasswordStore = useStepQuitPasswordStore();

const {
    data: examTemplates,
    isLoading: loading,
    error: examTemplatesQueryError,
} = useExamTemplates();
const errorLoading = computed(() =>
    toAppErrorOrUndefined(examTemplatesQueryError.value),
);

const { fetch: fetchTemplateDetail } = useExamTemplateDetail();

// Used to filter the template's supporter prefill to only users the current
// user is actually allowed to grant. Without this filter, copying
// `template.supporter` verbatim can include IDs the backend rejects with
// `grantDenied`, causing a 400 at submit.
const { data: grantableSupervisors, refetch: refetchSupervisors } =
    useSupervisors();

const errors = computed(() =>
    [errorLoading.value].filter((error) => error !== undefined),
);

// the exam takes its type from the template, so a type this GUI doesn't know can't be used
const unknownExamTypeOf = (template: ExamTemplateSelection) =>
    unknownEnumValue(EXAM_TEMPLATE_EXAM_TYPES, template.examType);

const handleSelect = async (template: ExamTemplateSelection) => {
    if (
        store.selectedExamTemplate?.id === template.id ||
        unknownExamTypeOf(template) !== undefined
    ) {
        return;
    }

    stepSupervisorsStore.$reset();
    stepClientGroupsStore.$reset();
    stepQuitPasswordStore.$reset();

    store.selectedExamTemplate = template;

    stepClientGroupsStore.selectedClientGroups =
        template.CLIENT_GROUP_TEMPLATES.filter(isHandledClientGroup);

    if (!grantableSupervisors.value) {
        await refetchSupervisors({ cancelRefetch: false });
    }
    if (
        grantableSupervisors.value &&
        store.selectedExamTemplate?.id === template.id
    ) {
        const grantableIds = new Set(
            grantableSupervisors.value.map((supervisor) => supervisor.modelId),
        );
        stepSupervisorsStore.selectedSupervisorIds = (
            template.supporter ?? []
        ).filter((id) => grantableIds.has(id));
    }

    if (template.EXAM_ATTRIBUTES.quitPassword && template.id !== undefined) {
        const detail = await fetchTemplateDetail(template.id.toString());
        if (detail && store.selectedExamTemplate?.id === template.id) {
            const templateQuitPassword =
                detail.EXAM_ATTRIBUTES.quitPassword ?? "";
            stepQuitPasswordStore.quitPassword = templateQuitPassword;
            stepQuitPasswordStore.templateQuitPassword = templateQuitPassword;
        }
    }
};

// With only one template to choose from, it is preselected; the step is
// still shown so the user sees which template got applied.
watch(
    () => examTemplates.value?.content,
    (templates) => {
        if (
            templates?.length === 1 &&
            store.selectedExamTemplate === undefined
        ) {
            void handleSelect(templates[0]);
        }
    },
    { immediate: true },
);
</script>

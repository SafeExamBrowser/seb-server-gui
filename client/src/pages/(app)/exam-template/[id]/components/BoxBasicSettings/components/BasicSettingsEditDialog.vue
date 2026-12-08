<template>
    <BoxActionButton
        icon="mdi-pencil"
        :label="$t('examTemplateDetail.boxes.basicSettings.dialogTitle')"
        @click="handleButtonEditClick"
    />

    <v-dialog
        v-model="dialogOpen"
        :max-width="thresholds.sm"
        :aria-labelledby="titleId"
    >
        <v-card>
            <v-card-title :id="titleId" tag="h2">
                {{ $t("examTemplateDetail.boxes.basicSettings.dialogTitle") }}
            </v-card-title>
            <v-card-text>
                <LoadingFallbackComponent :loading="loading" :errors="errors">
                    <FormBuilder v-model="formReady" :fields="formFields" />
                </LoadingFallbackComponent>
            </v-card-text>
            <v-card-actions>
                <v-spacer />
                <v-btn @click="handleButtonCancelClick">
                    {{ $t("general.cancelButton") }}
                </v-btn>
                <v-btn
                    color="primary"
                    :disabled="!formReady"
                    @click="handleButtonSaveClick"
                >
                    {{ $t("general.saveButton") }}
                </v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import { useQueryClient } from "@tanstack/vue-query";
import { computed, ref, useId } from "vue";
import { useDisplay } from "vuetify";
import {
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VCardTitle,
    VDialog,
    VSpacer,
} from "vuetify/components";

import BoxActionButton from "@/components/widgets/BoxActionButton.vue";
import FormBuilder from "@/components/widgets/formBuilder/FormBuilder.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import i18n from "@/i18n";
import { unknownEnumValue } from "@/models/codecs.ts";
import {
    type ExamType,
    toApiExamType,
    toSelectableExamType,
} from "@/models/exam.ts";
import {
    BasicSettings,
    EXAM_TEMPLATE_EXAM_TYPES,
    toApiClientConfigurationId,
    toSelectableClientConfigurationId,
} from "@/models/examTemplate.ts";
import { connectionConfigurationQueryOptions } from "@/pages/(app)/connection-configuration/api/useConnectionConfigurationQuery.ts";
import { useExamTemplateBasicSettingsFields } from "@/pages/(app)/exam-template/composables/useExamTemplateBasicSettingsFields.ts";
import { notify } from "@/services/notifications/notify";

const { basicSettings } = defineProps<{ basicSettings: BasicSettings }>();

const emit = defineEmits<{
    (e: "change", value: BasicSettings): void;
}>();

const queryClient = useQueryClient();

const { thresholds: thresholdsRef } = useDisplay();
const thresholds = computed(() => thresholdsRef.value);

const dialogOpen = ref(false);
const titleId = useId();
const formReady = ref(false);

const nameTransient = ref<string>();
const descriptionTransient = ref<string>();
const examTypeTransient = ref<ExamType>();
const clientConfigurationTransient = ref<string>();
const lmsIntegrationTransient = ref(false);
const institutionalDefaultTransient = ref(false);
const screenProctoringEnabledTransient = ref(false);

// TODO @andrei (TanStack Query migration): these name lookups (examTemplateNames + clientConfigurationNames)
// fetch eagerly on page mount even though they're only needed once this dialog is open. Gate the underlying
// queries with `enabled` tied to `dialogOpen` so they only run on open. The wizard consumer keeps them eager.
const { formFields, loading, errors } = useExamTemplateBasicSettingsFields(
    {
        name: nameTransient,
        description: descriptionTransient,
        examType: examTypeTransient,
        clientConfiguration: clientConfigurationTransient,
        lmsIntegration: lmsIntegrationTransient,
        institutionalDefault: institutionalDefaultTransient,
    },
    {
        screenProctoringEnabled: screenProctoringEnabledTransient,
        nameToExcludeFromBlacklist: computed(() => basicSettings.name),
        unknownExamType: computed(() =>
            unknownEnumValue(EXAM_TEMPLATE_EXAM_TYPES, basicSettings.examType),
        ),
    },
);

const handleButtonEditClick = async () => {
    nameTransient.value = basicSettings.name;
    descriptionTransient.value = basicSettings.description;
    examTypeTransient.value = toSelectableExamType(basicSettings.examType);

    if (basicSettings.clientConfigurationId) {
        const cc = await queryClient.fetchQuery(
            connectionConfigurationQueryOptions(
                String(basicSettings.clientConfigurationId),
            ),
        );
        if (cc.active === true) {
            clientConfigurationTransient.value =
                toSelectableClientConfigurationId(
                    basicSettings.clientConfigurationId,
                );
        } else {
            clientConfigurationTransient.value = undefined;
            notify.warning(
                `${i18n.global.t("examTemplateDetail.boxes.basicSettings.inactiveClientConfig.title")} ${cc.name}`,
                i18n.global.t(
                    "examTemplateDetail.boxes.basicSettings.inactiveClientConfig.text",
                ),
            );
        }
    } else {
        clientConfigurationTransient.value = toSelectableClientConfigurationId(
            basicSettings.clientConfigurationId,
        );
    }

    lmsIntegrationTransient.value = basicSettings.lmsIntegration;
    institutionalDefaultTransient.value = basicSettings.institutionalDefault;
    screenProctoringEnabledTransient.value =
        basicSettings.screenProctoringEnabled;
    dialogOpen.value = true;
};

const handleButtonCancelClick = () => {
    dialogOpen.value = false;
};

const handleButtonSaveClick = () => {
    emit("change", {
        name: nameTransient.value ?? basicSettings.name,
        description: descriptionTransient.value,
        examType: toApiExamType(examTypeTransient.value),
        clientConfigurationId: toApiClientConfigurationId(
            clientConfigurationTransient.value,
        ),
        lmsIntegration: lmsIntegrationTransient.value,
        institutionalDefault: institutionalDefaultTransient.value,
        screenProctoringEnabled: screenProctoringEnabledTransient.value,
    });
    dialogOpen.value = false;
};
</script>

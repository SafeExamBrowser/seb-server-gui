<template>
    <BoxActionButton
        icon="mdi-pencil"
        :label="$t('examDetail.boxes.sebKeys.edit')"
        :disabled="disabled || !sebRestriction"
        @click="handleButtonEditClick"
    />

    <v-dialog
        v-model="dialogOpen"
        :min-width="680"
        :max-width="thresholds.sm"
        :aria-labelledby="titleId"
    >
        <v-card>
            <v-card-title :id="titleId" tag="h2">
                {{ $t("examDetail.boxes.sebKeys.edit") }}
            </v-card-title>
            <v-card-text>
                <FormBuilder
                    ref="formRef"
                    v-model="formReady"
                    :fields="formFields"
                />
            </v-card-text>
            <v-card-actions>
                <v-spacer />
                <v-btn @click="handleButtonCloseClick">
                    {{ $t("general.closeButton") }}
                </v-btn>
                <v-btn
                    color="primary"
                    :disabled="!formReady || saving"
                    :loading="saving"
                    @click="handleButtonSaveClick"
                >
                    {{ $t("general.saveButton") }}
                </v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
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
import { useSEBKeyFields } from "@/pages/(app)/exam/[id]/components/BoxSEBKeys/composables/useSEBKeyFields";
import { useSaveSebRestrictionMutation } from "@/pages/(app)/exam/api/useSaveSebRestrictionMutation.ts";
import { applyBackendFieldErrors } from "@/services/errors/formErrorMapping.ts";
import { submitWithFormErrors } from "@/services/errors/submitWithFormErrors.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

const props = withDefaults(
    defineProps<{
        examId: number;
        disabled?: boolean;
    }>(),
    {
        disabled: false,
    },
);

const { thresholds: thresholdsRef } = useDisplay();
const thresholds = computed(() => thresholdsRef.value);

const dialogOpen = ref(false);
const titleId = useId();
const formReady = ref(false);
const formRef = ref<InstanceType<typeof FormBuilder>>();

const { sebRestriction, formFields, fillWithSavedKeys, editedSebRestriction } =
    useSEBKeyFields(props.examId);

const {
    mutateAsync: saveSebRestriction,
    isPending: saving,
    error: saveMutationError,
} = useSaveSebRestrictionMutation();
const saveError = computed(() =>
    toAppErrorOrUndefined(saveMutationError.value),
);

const BACKEND_FIELD_ALIASES = { browserExamKeys: "browserExamKey" };

const applyBackendErrors = (error: unknown) =>
    applyBackendFieldErrors(error, {
        aliases: BACKEND_FIELD_ALIASES,
        forms: [
            {
                form: formRef.value,
                fields: formFields.value.map((field) => field.name),
            },
        ],
    });

const handleButtonEditClick = () => {
    fillWithSavedKeys();
    dialogOpen.value = true;
};

const handleButtonCloseClick = () => {
    dialogOpen.value = false;
};

const handleButtonSaveClick = async () => {
    const edited = editedSebRestriction();
    if (!edited) {
        return;
    }

    const saved = await submitWithFormErrors({
        run: async () => {
            await saveSebRestriction({
                examId: props.examId,
                sebRestriction: edited,
            });
            return true;
        },
        applyErrors: applyBackendErrors,
        error: saveError,
        contextLabel: "exam",
    });
    if (!saved) {
        return;
    }

    dialogOpen.value = false;
};
</script>

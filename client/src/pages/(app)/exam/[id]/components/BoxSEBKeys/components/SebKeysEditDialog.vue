<template>
    <BoxActionButton
        icon="mdi-pencil"
        :label="$t('examDetail.boxes.sebKeys.edit')"
        :disabled="disabled"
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
                <LoadingFallbackComponent :loading="loading">
                    <FormBuilder v-model="formReady" :fields="formFields" />
                </LoadingFallbackComponent>
            </v-card-text>
            <v-card-actions>
                <v-spacer />
                <v-btn @click="handleButtonCloseClick">
                    {{ $t("general.closeButton") }}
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
import type { SebRestriction } from "@/models/sebRestriction.ts";
import { useSEBKeyFields } from "@/pages/(app)/exam/[id]/components/BoxSEBKeys/composables/useSEBKeyFields";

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

const emit = defineEmits<{
    (e: "change", value: SebRestriction): void;
}>();

const { sebRestriction, formFields, loading, reset, browserExamKeyRef } =
    useSEBKeyFields(props.examId);

const handleButtonEditClick = () => {
    reset();
    dialogOpen.value = true;
};

const handleButtonCloseClick = () => {
    dialogOpen.value = false;
};

const handleButtonSaveClick = () => {
    if (!sebRestriction.value) {
        return;
    }

    emit("change", {
        ...sebRestriction.value,
        browserExamKeys: browserExamKeyRef.value.split("\n"),
    });
    dialogOpen.value = false;
};
</script>

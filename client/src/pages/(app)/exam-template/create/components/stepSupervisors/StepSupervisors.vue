<template>
    <StepItem
        :title="$t('createTemplateExam.steps.supervisors.title')"
        :subtitle="$t('createTemplateExam.steps.supervisors.subtitle')"
        :manual-scroll-management="true"
    >
        <LoadingFallbackComponent :loading="loading" :errors="errors">
            <SupervisorPicker
                v-if="supervisors"
                v-model="stepSupervisorsStore.selectedSupervisorIds"
                data-testid="exam-template-step3"
                :supervisors="supervisors"
            />
        </LoadingFallbackComponent>
    </StepItem>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import StepItem from "@/components/widgets/stepItem/StepItem.vue";
import SupervisorPicker from "@/components/widgets/supervisorPicker/SupervisorPicker.vue";
import { useSupervisors } from "@/composables/useSupervisors.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

import { useStepSupervisorsStore } from "./composables/store/useStepSupervisorsStore.ts";

const { t } = useI18n();
const stepSupervisorsStore = useStepSupervisorsStore();
const {
    data: supervisors,
    isLoading: loading,
    error: supervisorsQueryError,
} = useSupervisors();
const errorLoading = computed(() =>
    toAppErrorOrUndefined(supervisorsQueryError.value),
);

const errors = computed(() => {
    if (loading.value) {
        return undefined;
    }

    return [
        errorLoading.value ? errorLoading.value : undefined,
        supervisors.value && supervisors.value.length < 1
            ? t("general.noData")
            : undefined,
    ].filter((error) => error !== undefined);
});
</script>

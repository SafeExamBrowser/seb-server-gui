<template>
    <StepItem
        :title="$t('createTemplateExam.steps.seb-settings.title')"
        :subtitle="$t('createTemplateExam.steps.seb-settings.subtitle')"
        data-testid="exam-template-step2"
    >
        <v-container class="ma-0 pa-0" :max-width="thresholds.xxl">
            <LoadingFallbackComponent :loading="loading" :errors="errors">
                <SEBSettings
                    v-if="configurationTemplateId !== undefined"
                    :configuration-template-id="configurationTemplateId"
                    data-testid="exam-template-step2"
                />
            </LoadingFallbackComponent>
        </v-container>
    </StepItem>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useDisplay } from "vuetify";
import { VContainer } from "vuetify/components";

import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import StepItem from "@/components/widgets/stepItem/StepItem.vue";

import SEBSettings from "./components/SEBSettings.vue";
import { useSEBSettings } from "./composables/useSEBSettings.ts";

const { configurationTemplateId, loading, errors } = useSEBSettings();

const { thresholds: thresholdsRef } = useDisplay();
const thresholds = computed(() => thresholdsRef.value);
</script>

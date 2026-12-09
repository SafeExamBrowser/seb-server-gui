<template>
    <span
        class="d-inline-flex align-center ga-1"
        :data-testid="INVALID_VALUE_MARKER_TEST_ID"
    >
        <span>{{ invalidValueText(value) }}</span>
        <v-tooltip :text="problem" location="top">
            <template #activator="{ props: activatorProps }">
                <v-icon
                    v-bind="activatorProps"
                    icon="mdi-alert"
                    color="warning"
                    size="small"
                    role="img"
                    aria-hidden="false"
                    :aria-label="problem"
                />
            </template>
        </v-tooltip>
    </span>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { VIcon, VTooltip } from "vuetify/components";

import type { InvalidValue } from "@/models/invalidValue.ts";
import {
    INVALID_VALUE_PROBLEM_I18N_KEYS,
    invalidValueText,
} from "@/utils/invalidValues.ts";

import { INVALID_VALUE_MARKER_TEST_ID } from "./invalidValueContracts.ts";

const props = defineProps<{
    value: InvalidValue;
}>();

const { t } = useI18n();

const problem = computed(() =>
    t(INVALID_VALUE_PROBLEM_I18N_KEYS[props.value.reason]),
);
</script>

<template>
    <v-empty-state
        class="fill-height"
        :data-testid="ERROR_STATE_TEST_ID"
        :icon="icon"
        :headline="headline"
        :title="message"
        :text="details"
        :color="color"
    >
        <template v-if="headingLevel" #title>
            <component :is="`h${headingLevel}`">{{ message }}</component>
        </template>
        <template v-if="backLink || report" #actions>
            <v-btn
                v-if="backLink"
                class="rounded"
                color="primary"
                rounded="sm"
                variant="flat"
                :active="false"
                :to="backLink.to"
            >
                {{ backLink.label }}
            </v-btn>
            <v-btn
                v-if="report"
                class="rounded"
                rounded="sm"
                variant="text"
                :data-testid="ERROR_STATE_COPY_TEST_ID"
                @click="handleCopyDetails"
            >
                {{ $t("errors.backend.unexpected.copyAction") }}
            </v-btn>
        </template>
    </v-empty-state>
</template>

<script setup lang="ts">
import { VBtn, VEmptyState } from "vuetify/components";

import type { HeadingLevel } from "@/components/widgets/types";
import { copyErrorReport } from "@/services/notifications/notify.ts";

import {
    ERROR_STATE_COPY_TEST_ID,
    ERROR_STATE_TEST_ID,
} from "./errorStateContracts.ts";
import type { ErrorStateBackLink } from "./types.ts";

const props = defineProps<{
    icon: string;
    message: string;
    headline?: string;
    details?: string;
    color?: string;
    backLink?: ErrorStateBackLink;
    headingLevel?: HeadingLevel;
    // an error report for technical support, offered as "Copy details"
    report?: string;
}>();

const handleCopyDetails = () => {
    if (!props.report) {
        return;
    }
    void copyErrorReport(props.report);
};
</script>

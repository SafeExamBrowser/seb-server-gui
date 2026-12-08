<template>
    <v-alert
        v-if="skippedRows.length > 0"
        class="mb-2"
        type="warning"
        variant="tonal"
        density="compact"
        :data-testid="`${dataTestId}-skipped-rows`"
    >
        {{ $t("errors.backend.unreadable.skippedRows", skippedRows.length) }}
        <template #append>
            <v-btn
                variant="text"
                size="small"
                :data-testid="`${dataTestId}-skipped-rows-copy`"
                @click="handleCopyDetails"
            >
                {{ $t("errors.backend.unexpected.copyAction") }}
            </v-btn>
        </template>
    </v-alert>
</template>

<script setup lang="ts">
import { VAlert, VBtn } from "vuetify/components";

import type { SkippedRow } from "@/models/types.ts";
import { formatSkippedRowsReport } from "@/services/errors/errorReport.ts";
import { copyErrorReport } from "@/services/notifications/notify.ts";

const props = defineProps<{
    skippedRows: SkippedRow[];
    dataTestId: string;
}>();

const handleCopyDetails = () => {
    void copyErrorReport(formatSkippedRowsReport(props.skippedRows));
};
</script>

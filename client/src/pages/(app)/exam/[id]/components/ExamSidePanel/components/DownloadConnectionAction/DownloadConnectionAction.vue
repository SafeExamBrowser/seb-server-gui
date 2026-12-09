<template>
    <ActionButton
        v-if="downloadConnectionVisible"
        :disabled="!downloadConnectionEnabled || !available || loading"
        :loading="loading"
        @click="handleClick"
    >
        {{ $t("examDetail.sidePanel.actions.downloadExamConnection") }}
    </ActionButton>

    <ConnectionConfigDialog
        v-model="dialogOpen"
        :connection-configurations="connectionConfigurations"
        @confirm="handleConnectionConfigConfirm"
    />
</template>

<script setup lang="ts">
import { computed } from "vue";

import type { Exam } from "@/models/exam.ts";
import { type Readable, validValue } from "@/models/invalidValue.ts";
import ActionButton from "@/pages/(app)/exam/[id]/components/ExamSidePanel/components/ActionButton.vue";
import { GUIAction, useAbilities } from "@/services/ability.ts";

import ConnectionConfigDialog from "./components/ConnectionConfigDialog.vue";
import { useDownloadExamConnection } from "./composables/useDownloadExamConnection.ts";

const props = defineProps<{
    exam?: Readable<Exam>;
}>();

const ability = useAbilities();

const downloadConnectionVisible = computed(() =>
    ability.canDo(GUIAction.DOWNLOAD_EXAM_CONNECTION),
);

const downloadConnectionEnabled = computed(() =>
    ability.canDoExamAction(GUIAction.DOWNLOAD_EXAM_CONNECTION, props.exam),
);

const {
    dialogOpen,
    connectionConfigurations,
    available,
    loading,
    start: startConnectionDownload,
    download: downloadConnection,
} = useDownloadExamConnection({
    exam: () => props.exam,
    enabled: () => downloadConnectionEnabled.value,
});

const handleClick = () => {
    // if there is a default connection configuration set for the exam we use this
    const configId = validValue(
        props.exam?.additionalAttributes,
    )?.DEFAULT_CONNECTION_CONFIGURATION;
    if (configId !== undefined) {
        downloadConnection(Number(configId));
        return;
    }

    // otherwise open selection to select a connection configuration for download
    startConnectionDownload();
};

const handleConnectionConfigConfirm = (connectionConfigurationId: number) =>
    downloadConnection(connectionConfigurationId);
</script>

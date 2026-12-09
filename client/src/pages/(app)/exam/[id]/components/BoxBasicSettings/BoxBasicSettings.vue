<template>
    <LoadingFallbackComponent :loading="loading" :errors="errors">
        <DetailBox :title="$t('examDetail.boxes.basicSettings.title')">
            <template #action>
                <BasicSettingsEditDialog
                    v-if="!editHidden"
                    :basic-settings="basicSettings"
                    :exam-with-u-r-l="examWithURL"
                    :edit-disabled="editDisabled"
                    :edit-tooltip="editTooltip"
                    :screen-proctoring-edit-disabled="
                        screenProctoringEditDisabled
                    "
                    :consecutive-exam-names="consecutiveExamNames"
                    :save="save"
                    :save-error="saveError"
                />
            </template>

            <KeyValueList :items="items" class="pt-4" />
        </DetailBox>
    </LoadingFallbackComponent>
</template>

<script setup lang="ts">
import { computed } from "vue";

import DetailBox from "@/components/widgets/DetailBox.vue";
import KeyValueList from "@/components/widgets/keyValueList/KeyValueList.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import type { AppError } from "@/services/errors/types.ts";

import BasicSettingsEditDialog from "./components/BasicSettingsEditDialog.vue";
import { useBasicSettingsItems } from "./composables/useBasicSettingsItems.ts";
import type { BasicSettings, BasicSettingsChanges } from "./types.ts";

const {
    examId,
    basicSettings,
    examWithURL,
    editDisabled,
    editTooltip = undefined,
    saveError = undefined,
} = defineProps<{
    examId: number;
    basicSettings: BasicSettings;
    examWithURL: boolean;
    editHidden: boolean;
    editDisabled: boolean;
    editTooltip?: string;
    screenProctoringEditDisabled: boolean;
    save: (value: BasicSettingsChanges) => Promise<unknown>;
    saveError?: AppError;
}>();

const { items, consecutiveExamNames, loading, errors } = useBasicSettingsItems(
    examId,
    computed(() => basicSettings),
    computed(() => examWithURL),
);
</script>

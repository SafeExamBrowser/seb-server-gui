<template>
    <DetailBox :title="$t('examDetail.boxes.sebSettings.title')">
        <template #action>
            <SebSettingsEditDialog
                v-if="!editHidden && activeSebClientCount !== undefined"
                :exam-id="examId"
                :edit-disabled="editDisabled"
                :active-seb-clients="activeSebClientCount"
                :notify-published="updateData"
            />
        </template>

        <LoadingFallbackComponent
            :loading="lastModifiedLoading"
            :errors="
                activeSebClientCountError ? [activeSebClientCountError] : []
            "
        >
            <KeyValueList
                v-if="lastModifiedItems.length > 0"
                :items="lastModifiedItems"
                class="pt-4"
            />
        </LoadingFallbackComponent>
    </DetailBox>
</template>

<script setup lang="ts">
import { computed } from "vue";

import DetailBox from "@/components/widgets/DetailBox.vue";
import KeyValueList from "@/components/widgets/keyValueList/KeyValueList.vue";
import { KeyValueItem } from "@/components/widgets/keyValueList/types.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import { useActiveSebClientCountQuery } from "@/pages/(app)/exam/api/useActiveSebClientCountQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

import SebSettingsEditDialog from "./components/SebSettingsEditDialog.vue";

const { examId, lastModifiedItems, updateData } = defineProps<{
    examId: number;
    editHidden: boolean;
    editDisabled: boolean;
    lastModifiedItems: KeyValueItem[];
    lastModifiedLoading: boolean;
    updateData: () => void;
}>();

const { data: activeSebClientCount, error: activeSebClientCountQueryError } =
    useActiveSebClientCountQuery(computed(() => examId));
const activeSebClientCountError = computed(() =>
    toAppErrorOrUndefined(activeSebClientCountQueryError.value),
);
</script>

<template>
    <DetailBox :title="$t('examDetail.boxes.sebKeys.title')">
        <template #action>
            <SebKeysEditDialog
                :exam-id="examId"
                :disabled="editDisabled"
                @change="handleChange"
            />
        </template>

        <LoadingFallbackComponent
            :loading="lastModifiedLoading || loading"
            :errors="error ? [error] : []"
        >
            <KeyValueList v-if="items.length > 0" :items="items" class="pt-4" />
        </LoadingFallbackComponent>
    </DetailBox>
</template>

<script setup lang="ts">
import { toRef } from "vue";

import DetailBox from "@/components/widgets/DetailBox.vue";
import KeyValueList from "@/components/widgets/keyValueList/KeyValueList.vue";
import { KeyValueItem } from "@/components/widgets/keyValueList/types.ts";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import type { SebRestriction } from "@/models/sebRestriction.ts";
import { useSaveSebRestrictionMutation } from "@/pages/(app)/exam/api/useSaveSebRestrictionMutation.ts";
import { notify } from "@/services/notifications/notify.ts";

import SebKeysEditDialog from "./components/SebKeysEditDialog.vue";
import { useSEBKeyItems } from "./composables/useSEBKeyItems.ts";

const props = defineProps<{
    examId: number;
    // exams with URL have no assessment tool to check browser exam keys
    hasBrowserExamKeys: boolean;
    lastModifiedItems: KeyValueItem[];
    lastModifiedLoading: boolean;
    editDisabled: boolean;
}>();

const { items, loading, error } = useSEBKeyItems(
    props.examId,
    toRef(() => props.hasBrowserExamKeys),
    toRef(() => props.lastModifiedItems),
);

const { mutateAsync: saveSebRestriction } = useSaveSebRestrictionMutation();

const handleChange = async (sebRestriction: SebRestriction) => {
    try {
        await saveSebRestriction({ examId: props.examId, sebRestriction });
    } catch (error) {
        notify.serverError(error);
    }
};
</script>

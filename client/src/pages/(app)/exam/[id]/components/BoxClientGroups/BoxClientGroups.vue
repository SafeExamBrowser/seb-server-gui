<template>
    <DetailBox>
        <LoadingFallbackComponent :loading="loading" :errors="boxErrors">
            <SkippedRowsNotice
                :skipped-rows="skippedRows"
                :data-test-id="clientGroupsTableConfig.testIdBase"
            />
            <ClientGroupsTable :deps="tableDeps" />
        </LoadingFallbackComponent>
    </DetailBox>
</template>

<script setup lang="ts">
import { computed } from "vue";

import ClientGroupsTable from "@/components/widgets/clientGroupsTable/ClientGroupsTable.vue";
import { clientGroupsTableConfig } from "@/components/widgets/clientGroupsTable/clientGroupsTableConfig.ts";
import DetailBox from "@/components/widgets/DetailBox.vue";
import SkippedRowsNotice from "@/components/widgets/entity-table/components/SkippedRowsNotice.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import type { Exam } from "@/models/exam.ts";

import { useClientGroupsBox } from "./composables/useClientGroupsBox.ts";

const { examId, exam = undefined } = defineProps<{
    examId: number;
    exam?: Exam;
}>();

const examRef = computed(() => exam);

const { tableDeps, skippedRows, loading, error } = useClientGroupsBox(
    examId,
    examRef,
);

const boxErrors = computed(() => (error.value ? [error.value] : []));
</script>

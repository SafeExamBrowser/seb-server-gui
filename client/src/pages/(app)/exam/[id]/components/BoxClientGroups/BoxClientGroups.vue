<template>
    <DetailBox>
        <LoadingFallbackComponent :loading="loading" :errors="boxErrors">
            <ClientGroupsTable :deps="tableDeps" />
        </LoadingFallbackComponent>
    </DetailBox>
</template>

<script setup lang="ts">
import { computed } from "vue";

import ClientGroupsTable from "@/components/widgets/clientGroupsTable/ClientGroupsTable.vue";
import DetailBox from "@/components/widgets/DetailBox.vue";
import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import type { Exam } from "@/models/exam.ts";
import type { Readable } from "@/models/invalidValue.ts";

import { useClientGroupsBox } from "./composables/useClientGroupsBox.ts";

const { examId, exam = undefined } = defineProps<{
    examId: number;
    exam?: Readable<Exam>;
}>();

const examRef = computed(() => exam);

const { tableDeps, loading, error } = useClientGroupsBox(examId, examRef);

const boxErrors = computed(() => (error.value ? [error.value] : []));
</script>

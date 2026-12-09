<template>
    <ActionButton v-if="monitorVisible" :to="monitoringRoute">
        {{ $t("examDetail.sidePanel.actions.monitorExam") }}
    </ActionButton>
</template>

<script setup lang="ts">
import { computed } from "vue";

import { type Exam, EXAM_STATUS } from "@/models/exam.ts";
import { type Readable, validValue } from "@/models/invalidValue.ts";
import { typedTo } from "@/router/typedTo.ts";
import { GUIComponent, useAbilities } from "@/services/ability.ts";

import ActionButton from "./ActionButton.vue";

const props = defineProps<{
    exam?: Readable<Exam>;
}>();

const ability = useAbilities();

const monitorVisible = computed(
    () =>
        ability.canView(GUIComponent.MONITORING) &&
        (props.exam?.status === EXAM_STATUS.RUNNING ||
            props.exam?.status === EXAM_STATUS.TEST_RUN),
);

const monitoringRoute = computed(() => {
    const examId = validValue(props.exam?.id);
    if (examId === undefined) {
        return undefined;
    }

    return typedTo({
        name: "/(app)/monitoring/[examId]/",
        params: { examId: String(examId) },
    });
});
</script>

<template>
    <ActionButton
        v-if="sebLockVisible"
        :active="sebLockActive"
        :disabled="!sebLockEnabled"
        @click="handleClick"
    >
        {{
            $t(
                sebLockActive
                    ? "examDetail.sidePanel.actions.sebLockApplied"
                    : "examDetail.sidePanel.actions.applySebLock",
            )
        }}
    </ActionButton>
</template>

<script setup lang="ts">
import { computed } from "vue";

import { useAssessmentToolQuery } from "@/composables/useAssessmentToolQuery.ts";
import type { Exam } from "@/models/exam.ts";
import { LMSFeatureEnum } from "@/models/seb-server/assessmentToolEnums.ts";
import ActionButton from "@/pages/(app)/exam/[id]/components/ExamSidePanel/components/ActionButton.vue";
import { GUIAction, useAbilities } from "@/services/ability.ts";
import * as generalUtils from "@/utils/generalUtils.ts";

const props = defineProps<{
    exam?: Exam;
    sebLockActive?: boolean;
}>();

const emit = defineEmits<{
    toggle: [];
}>();

const ability = useAbilities();

const { data: assessmentTool } = useAssessmentToolQuery(
    computed(() =>
        props.exam?.lmsSetupId === undefined
            ? undefined
            : String(props.exam.lmsSetupId),
    ),
);

const sebLockVisible = computed(() => {
    if (!ability.canDo(GUIAction.APPLY_SEB_LOCK)) {
        return false;
    }

    // the action names the lock's state, so it waits until the state is known
    if (!assessmentTool.value || props.sebLockActive === undefined) {
        return false;
    }

    return generalUtils.hasLMSFeature(
        assessmentTool.value.lmsType,
        LMSFeatureEnum.SEB_RESTRICTION,
    );
});

const sebLockEnabled = computed(() =>
    ability.canDoExamAction(GUIAction.APPLY_SEB_LOCK, props.exam ?? null),
);

const handleClick = () => {
    emit("toggle");
};
</script>

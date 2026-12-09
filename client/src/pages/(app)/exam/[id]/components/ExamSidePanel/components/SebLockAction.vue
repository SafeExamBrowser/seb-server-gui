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
import { LMS_TYPES } from "@/models/assessmentTool.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import type { Exam } from "@/models/exam.ts";
import { type Readable, validValue } from "@/models/invalidValue.ts";
import ActionButton from "@/pages/(app)/exam/[id]/components/ExamSidePanel/components/ActionButton.vue";
import { GUIAction, useAbilities } from "@/services/ability.ts";

const props = defineProps<{
    exam?: Readable<Exam>;
    sebLockActive?: boolean;
}>();

const emit = defineEmits<{
    toggle: [];
}>();

const SEB_RESTRICTION_LMS_TYPES = [
    "MOCKUP",
    "OPEN_EDX",
    "MOODLE_PLUGIN",
    "ANS_DELFT",
    "OPEN_OLAT",
] satisfies (typeof LMS_TYPES)[number][];

const ability = useAbilities();

const { data: assessmentTool } = useAssessmentToolQuery(
    computed(() => {
        const lmsSetupId = validValue(props.exam?.lmsSetupId);
        return lmsSetupId === undefined ? undefined : String(lmsSetupId);
    }),
);

const sebLockVisible = computed(() => {
    if (!ability.canDo(GUIAction.APPLY_SEB_LOCK)) {
        return false;
    }

    // the action names the lock's state, so it waits until the state is known
    if (!assessmentTool.value || props.sebLockActive === undefined) {
        return false;
    }

    return isKnownEnumValue(
        SEB_RESTRICTION_LMS_TYPES,
        assessmentTool.value.lmsType,
    );
});

const sebLockEnabled = computed(() =>
    ability.canDoExamAction(GUIAction.APPLY_SEB_LOCK, props.exam),
);

const handleClick = () => {
    emit("toggle");
};
</script>

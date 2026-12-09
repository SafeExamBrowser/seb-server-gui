<template>
    <ActionButton
        v-if="excludeFromDeletionVisible"
        :active="excludedFromDeletion"
        @click="handleClick"
    >
        {{
            $t(
                excludedFromDeletion
                    ? "examDetail.sidePanel.actions.excludedFromDeletion"
                    : "examDetail.sidePanel.actions.excludeFromDeletion",
            )
        }}
    </ActionButton>
</template>

<script setup lang="ts">
import { computed } from "vue";

import type { Exam } from "@/models/exam.ts";
import type { Readable } from "@/models/invalidValue.ts";
import { GUIAction, useAbilities } from "@/services/ability.ts";

import ActionButton from "./ActionButton.vue";

const props = defineProps<{
    exam?: Readable<Exam>;
}>();

const emit = defineEmits<{
    toggle: [];
}>();

const ability = useAbilities();

const excludeFromDeletionVisible = computed(() =>
    ability.canDoExamAction(GUIAction.EXCLUDE_FROM_DELETION, props.exam),
);

const excludedFromDeletion = computed(
    () => props.exam?.excludeFromDeletion === true,
);

const handleClick = () => {
    emit("toggle");
};
</script>

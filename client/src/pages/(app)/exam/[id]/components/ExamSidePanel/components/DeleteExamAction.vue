<template>
    <ActionButton
        v-if="deleteVisible"
        color="error"
        variant="outlined"
        :disabled="!deleteEnabled"
        @click="handleClick"
    >
        <v-icon start>mdi-delete-outline</v-icon>
        {{ $t("examDetail.sidePanel.actions.deleteExam") }}
    </ActionButton>

    <DeleteConfirmDialog
        v-model="deleteDialogOpen"
        :title="$t('examDetail.deleteDialog.title')"
        :text="$t('examDetail.deleteDialog.text')"
        :confirm-label="$t('examDetail.deleteDialog.action')"
        :detail-text="exam && readableText(exam.quizName)"
        @confirm="handleConfirm"
    />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { VIcon } from "vuetify/components";

import DeleteConfirmDialog from "@/components/widgets/confirmDialog/DeleteConfirmDialog.vue";
import type { Exam } from "@/models/exam.ts";
import type { Readable } from "@/models/invalidValue.ts";
import { GUIAction, useAbilities } from "@/services/ability.ts";
import { readableText } from "@/utils/invalidValues.ts";

import ActionButton from "./ActionButton.vue";

const props = defineProps<{
    exam?: Readable<Exam>;
}>();

const emit = defineEmits<{
    delete: [];
}>();

const ability = useAbilities();

const excludedFromDeletion = computed(
    () => props.exam?.excludeFromDeletion === true,
);

const deleteVisible = computed(() => ability.canDo(GUIAction.DELETE_EXAM));

const deleteEnabled = computed(
    () =>
        ability.canDoExamAction(GUIAction.DELETE_EXAM, props.exam) &&
        !excludedFromDeletion.value,
);

const deleteDialogOpen = ref(false);

const handleClick = () => {
    deleteDialogOpen.value = true;
};

const handleConfirm = () => {
    deleteDialogOpen.value = false;
    emit("delete");
};
</script>

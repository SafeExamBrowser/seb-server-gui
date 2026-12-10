<template>
    <DetailBox>
        <ClientGroupsTable :deps="tableDeps" />
    </DetailBox>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import ClientGroupsTable from "@/components/widgets/clientGroupsTable/ClientGroupsTable.vue";
import { ClientGroupsTableDeps } from "@/components/widgets/clientGroupsTable/types.ts";
import DetailBox from "@/components/widgets/DetailBox.vue";
import type {
    ClientGroup,
    ClientGroupExisting,
    ReadableClientGroup,
} from "@/models/clientGroup.ts";
import { useCreateExamTemplateClientGroupMutation } from "@/pages/(app)/exam-template/api/useCreateExamTemplateClientGroupMutation.ts";
import { useDeleteExamTemplateClientGroupMutation } from "@/pages/(app)/exam-template/api/useDeleteExamTemplateClientGroupMutation.ts";
import { useEditExamTemplateClientGroupMutation } from "@/pages/(app)/exam-template/api/useEditExamTemplateClientGroupMutation.ts";
import { notify } from "@/services/notifications/notify.ts";

const { examTemplateId, clientGroups, screenProctoring } = defineProps<{
    examTemplateId: number;
    clientGroups: ReadableClientGroup[];
    screenProctoring: ClientGroupsTableDeps["screenProctoring"];
}>();

const { t } = useI18n();

const createMutation = useCreateExamTemplateClientGroupMutation();
const editMutation = useEditExamTemplateClientGroupMutation();
const deleteMutation = useDeleteExamTemplateClientGroupMutation();

const createItem = async (group: ClientGroup) => {
    await createMutation.mutateAsync({ examTemplateId, group });
};

const updateItem = async (group: ClientGroupExisting) => {
    await editMutation.mutateAsync({ examTemplateId, group });
};

const deleteItem = async (group: ClientGroupExisting) => {
    try {
        await deleteMutation.mutateAsync({
            examTemplateId,
            clientGroupId: group.id,
        });
    } catch (error) {
        notify.serverError(error, {
            titleOverride: t(
                "examTemplateDetail.boxes.groups.errors.deleteFailed",
            ),
        });
    }
};

const tableDeps = {
    clientGroups: computed(() => clientGroups),
    screenProctoring,
    createItem,
    updateItem,
    deleteItem,
    confirmDelete: true,
};
</script>

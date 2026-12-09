import { computed, type Ref } from "vue";

import { ClientGroupsTableDeps } from "@/components/widgets/clientGroupsTable/types.ts";
import { useExamClientGroupsQuery } from "@/composables/useExamClientGroupsQuery.ts";
import i18n from "@/i18n";
import { ClientGroup, ClientGroupExisting } from "@/models/clientGroup.ts";
import type { Exam } from "@/models/exam.ts";
import {
    isInvalidValue,
    type Readable,
    validValue,
} from "@/models/invalidValue.ts";
import { useExamActionAccess } from "@/pages/(app)/exam/[id]/composables/useExamActionAccess.ts";
import { useApplyScreenProctoringGroupsMutation } from "@/pages/(app)/exam/api/useApplyScreenProctoringGroupsMutation.ts";
import { useCreateExamClientGroupMutation } from "@/pages/(app)/exam/api/useCreateExamClientGroupMutation.ts";
import { useDeleteExamClientGroupMutation } from "@/pages/(app)/exam/api/useDeleteExamClientGroupMutation.ts";
import { useEditExamClientGroupMutation } from "@/pages/(app)/exam/api/useEditExamClientGroupMutation.ts";
import { GUIAction } from "@/services/ability.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";
import { getScreenProctoringForExam } from "@/utils/clientGroup.ts";

export const useClientGroupsBox = (
    examId: number,
    exam: Readonly<Ref<Readable<Exam> | undefined>>,
) => {
    const groupsQuery = useExamClientGroupsQuery(examId);

    const clientGroups = computed(() => groupsQuery.data.value?.content ?? []);
    const skippedRows = computed(() => groupsQuery.data.value?.skipped ?? []);

    const { hidden: editHidden, disabled: actionDisabled } =
        useExamActionAccess(exam, GUIAction.EDIT_CLIENT_GROUPS);

    // the screen proctoring settings live among the additional attributes, and the edits apply the
    // screen-proctored groups by them, so invalid ones allow no edit
    const additionalAttributes = computed(
        () => exam.value?.additionalAttributes,
    );
    const editDisabled = computed(
        () =>
            actionDisabled.value || isInvalidValue(additionalAttributes.value),
    );

    const screenProctoring = computed(() =>
        getScreenProctoringForExam(validValue(additionalAttributes.value)),
    );

    const createMutation = useCreateExamClientGroupMutation();
    const editMutation = useEditExamClientGroupMutation();
    const deleteMutation = useDeleteExamClientGroupMutation();
    const applyMutation = useApplyScreenProctoringGroupsMutation();

    // TODO @Andreas: replace this by calling the new exam groups endpoint, once it exists
    const applyScreenProctoringGroups = async (change: {
        add?: number;
        remove?: number;
    }) => {
        if (!screenProctoring.value.enabled) {
            return;
        }

        const selection = new Set(
            clientGroups.value
                .filter((group) => group.screenProctoringEnabled)
                .map((group) => group.id),
        );

        if (change.add !== undefined) {
            selection.add(change.add);
        }

        if (change.remove !== undefined) {
            selection.delete(change.remove);
        }

        await applyMutation.mutateAsync({
            examId,
            clientGroupIds: [...selection],
        });
    };

    const createItem = async (group: ClientGroup) => {
        const created = await createMutation.mutateAsync({ examId, group });

        if (group.screenProctoringEnabled) {
            await applyScreenProctoringGroups({ add: created.id });
        }
    };

    const updateItem = async (group: ClientGroupExisting) => {
        const wasScreenProctored =
            clientGroups.value.find((existing) => existing.id === group.id)
                ?.screenProctoringEnabled ?? false;

        await editMutation.mutateAsync({ examId, group });

        if (group.screenProctoringEnabled !== wasScreenProctored) {
            await applyScreenProctoringGroups(
                group.screenProctoringEnabled
                    ? { add: group.id }
                    : { remove: group.id },
            );
        }
    };

    const deleteItem = async (group: ClientGroupExisting) => {
        try {
            await deleteMutation.mutateAsync({
                examId,
                clientGroupId: group.id,
            });

            if (group.screenProctoringEnabled) {
                await applyScreenProctoringGroups({ remove: group.id });
            }
        } catch (error) {
            notify.serverError(error, {
                titleOverride: i18n.global.t(
                    "examDetail.boxes.clientGroups.errors.deleteFailed",
                ),
            });
        }
    };

    const tableDeps: ClientGroupsTableDeps = {
        clientGroups,
        screenProctoring: {
            enabled: computed(() => screenProctoring.value.enabled),
            collectionStrategy: computed(
                () => screenProctoring.value.collectionStrategy,
            ),
            fallbackGroupName: computed(
                () => screenProctoring.value.fallbackGroupName,
            ),
        },
        access: {
            hidden: editHidden,
            disabled: editDisabled,
        },
        createItem,
        updateItem,
        deleteItem,
        confirmDelete: true,
        skippedRows,
    };

    // only the initial load may swap the table for the loading/error fallback;
    // background refetches after a mutation must not tear down the box
    const initialLoad = computed(() => groupsQuery.data.value === undefined);

    return {
        tableDeps,
        loading: groupsQuery.isLoading,
        error: computed(() =>
            initialLoad.value
                ? toAppErrorOrUndefined(groupsQuery.error.value)
                : undefined,
        ),
    };
};

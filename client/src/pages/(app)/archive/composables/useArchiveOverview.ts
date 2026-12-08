import { computed, reactive, type Ref, ref } from "vue";
import { RouteLocationAsRelative } from "vue-router";

import { useEntityStatusFlow } from "@/components/widgets/entity-table/composables/useEntityStatusFlow.ts";
import { useMultiRowSelection } from "@/components/widgets/entity-table/composables/useMultiRowSelection.ts";
import { useMultiSelectionFlow } from "@/components/widgets/entity-table/composables/useMultiSelectionFlow.ts";
import { TableItem } from "@/components/widgets/entity-table/types.ts";
import { SearchBarAction } from "@/components/widgets/searches/types.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import { EXAM_STATUS, EXAM_STATUS_VALUES } from "@/models/exam.ts";
import { useArchiveExamMutation } from "@/pages/(app)/archive/api/useArchiveExamMutation.ts";
import { useArchiveList } from "@/pages/(app)/archive/composables/useArchiveList.ts";
import { useArchiveTableActions } from "@/pages/(app)/archive/composables/useArchiveTableAdditions.ts";
import { useExamTableHeaders } from "@/pages/(app)/exam/composables/useExamTableHeaders.ts";
import { useExcludeFromDeletionAction } from "@/pages/(app)/exam/composables/useExcludeFromDeletionAction.ts";
import router from "@/router/router.ts";
import {
    toAppError,
    toAppErrorOrUndefined,
} from "@/services/errors/toAppError.ts";
import type { AppError } from "@/services/errors/types.ts";
import { translate } from "@/utils/generalUtils.ts";

export const useArchiveOverview = () => {
    const { headers, cellFormatters } = useExamTableHeaders();

    // add Exclude from Deletion header
    headers.value.push({
        title: translate(`examDetail.sidePanel.actions.excludedFromDeletion`),
        key: "excludeFromDeletion",
        width: "8%",
        sortable: false,
        align: "center",
    });

    const list = useArchiveList();

    const excludeFromDeletion = useExcludeFromDeletionAction();
    const toggleExcludeFromDeletion = async (item: TableItem) => {
        await excludeFromDeletion.toggleExcludeFromDeletion(item);
        list.reloadList();
    };

    const {
        mutateAsync: archive,
        error: archiveMutationError,
        isPending: archiveLoading,
    } = useArchiveExamMutation();
    const archiveError = computed(() =>
        toAppErrorOrUndefined(archiveMutationError.value),
    );

    const archiveSingleFlow = useEntityStatusFlow({
        toggle: async (item) => {
            try {
                await archive(Number(item.id));
            } catch {
                /* empty */
            }
        },
        error: archiveError,
        loading: archiveLoading,
        contextLabel: "exam.archive",
        onStatusChangeSuccess: list.reloadList,
    });

    // the exams are archived at once, and the mutation's error is only the last one's
    const archiveMultipleError = ref<AppError>();
    const archiveMultipleExams = async (selection: Ref<string[]>) => {
        const results = await Promise.allSettled(
            selection.value.map((id) => archive(Number(id))),
        );
        const failure = results.find(
            (result): result is PromiseRejectedResult =>
                result.status === "rejected",
        );
        archiveMultipleError.value =
            failure === undefined ? undefined : toAppError(failure.reason);
    };

    const multiSelectionFlow = useMultiSelectionFlow({
        process: archiveMultipleExams,
        clearSelection: () => (multiSelection.value.selectionModel.value = []),
        error: archiveMultipleError,
        loading: archiveLoading,
        contextLabel: "exam.archive",
        onSuccess: list.reloadList,
    });

    const examDetailRoute = (
        item: TableItem,
    ): RouteLocationAsRelative | null =>
        item.id != null
            ? {
                  name: "/(app)/exam/[id]/",
                  params: { id: String(item.id) },
              }
            : null;

    const rowActions = useArchiveTableActions({
        onArchiveExam: archiveSingleFlow.openStatusDialog,
        canArchiveExam: canArchive,
        onNavigate: (item) => {
            const target = examDetailRoute(item);
            if (!target) {
                // TODO @andrei implement error handling
                return;
            }
            void router.push(target);
        },
    });

    const multiSelection = useMultiRowSelection({
        key: "id",
        rowSelectionDisabled: (item) => !canArchive(item),
    });

    const multiSelectionActions: SearchBarAction[] = [
        {
            key: "archiveAll",
            icon: "mdi-archive",
            label: "examList.actions.archiveSelected",
            onClick: () =>
                multiSelectionFlow.openActionDialog(multiSelection.value),
            disabled: () =>
                multiSelection.value.selectionModel.value.length < 1,
        },
    ];

    return {
        list: reactive({
            items: list.items,
            pageCount: list.pageCount,
            skippedRows: list.skippedRows,
            errors: list.errors,
            options: list.options,
            headers,
            cellFormatters,
            loading: list.loading,
            actions: rowActions,
            selection: multiSelection,
            searchInputValue: list.searchInputValue,
            searchField: list.searchField,
            selectedFilters: list.selectedFilters,
            filterSections: list.filterSections,
            dateValue: list.dateValue,
            onSearch: list.onSearch,
            onClearSearch: list.onClearSearch,
            setFilters: list.setFilters,
            setDate: list.setDate,
            clearAll: list.clearAll,
            loadItems: list.loadItems,
            reloadList: list.reloadList,
            toggleExcludeFromDeletion,
        }),
        archiveFlow: reactive({
            dialogOpen: archiveSingleFlow.statusDialogOpen,
            target: archiveSingleFlow.statusTarget,
            openDialog: archiveSingleFlow.openStatusDialog,
            confirm: archiveSingleFlow.confirmStatusChange,
        }),
        archiveMultiFlow: reactive({
            dialogOpen: multiSelectionFlow.selectionDialogOpen,
            target: multiSelectionFlow.selectionTarget,
            openDialog: multiSelectionFlow.openActionDialog,
            confirm: multiSelectionFlow.confirmAction,
            loading: multiSelectionFlow.statusLoading,
        }),
        multiSelectionActions,
    };
};

// a status this GUI doesn't know may not be archivable, so it offers no archiving
function canArchive(item: TableItem): boolean {
    return (
        typeof item.status === "string" &&
        isKnownEnumValue(EXAM_STATUS_VALUES, item.status) &&
        item.status !== EXAM_STATUS.ARCHIVED
    );
}

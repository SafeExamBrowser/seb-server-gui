import { computed, reactive } from "vue";
import { type RouteLocationAsRelative, useRouter } from "vue-router";

import type { TableItem } from "@/components/widgets/entity-table/types.ts";
import {
    type ExamTemplateTableItem,
    isExamTemplateTableItem,
} from "@/pages/(app)/exam-template/types.ts";

import { useExamTemplateCopyFlow } from "./useExamTemplateCopyFlow.ts";
import { useExamTemplateDeleteFlow } from "./useExamTemplateDeleteFlow.ts";
import { useExamTemplateList } from "./useExamTemplateList.ts";
import { useExamTemplateTableActions } from "./useExamTemplateTableActions.ts";
import { useExamTemplateTableHeaders } from "./useExamTemplateTableHeaders.ts";

export const useExamTemplateOverview = () => {
    const router = useRouter();

    const createExamTemplateDetailRoute = (
        item: ExamTemplateTableItem,
    ): RouteLocationAsRelative => ({
        name: "/(app)/exam-template/[id]/",
        params: { id: item.id },
    });

    const tableDetailRoute = (
        item: TableItem,
    ): RouteLocationAsRelative | null => {
        if (!isExamTemplateTableItem(item)) {
            return null;
        }

        return createExamTemplateDetailRoute(item);
    };

    const { headers, cellFormatters } = useExamTemplateTableHeaders();

    const {
        items,
        pageCount,
        skippedRows,
        loading,
        errors,
        options,
        searchInputValue,
        searchField,
        selectedFilters,
        filterSections,
        onSearch,
        onClearSearch,
        setFilters,
        clearAll,
        loadItems,
        reloadList,
    } = useExamTemplateList();

    const {
        deleteDialogOpen,
        deleteDetailText,
        deleteLoading,
        openDeleteDialog,
        confirmDelete,
    } = useExamTemplateDeleteFlow({ onDeleteSuccess: reloadList });

    const { copy, copyLoading } = useExamTemplateCopyFlow({
        onCopySuccess: reloadList,
    });

    const tableLoading = computed(
        () => loading.value || deleteLoading.value || copyLoading.value,
    );

    const actions = useExamTemplateTableActions({
        onEdit: (item) => {
            router.push(createExamTemplateDetailRoute(item));
        },
        onCopy: (item) => {
            copy(item);
        },
        onDelete: openDeleteDialog,
    });

    return {
        list: reactive({
            items,
            pageCount,
            skippedRows,
            errors,
            options,
            headers,
            cellFormatters,
            loading: tableLoading,
            detailRoute: tableDetailRoute,
            actions,
            searchInputValue,
            searchField,
            selectedFilters,
            filterSections,
            onSearch,
            onClearSearch,
            setFilters,
            clearAll,
            loadItems,
        }),
        deleteFlow: reactive({
            dialogOpen: deleteDialogOpen,
            detailText: deleteDetailText,
            confirm: confirmDelete,
        }),
    };
};

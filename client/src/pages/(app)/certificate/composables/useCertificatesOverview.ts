import { computed, reactive } from "vue";

import { useEntityDeleteFlow } from "@/components/widgets/entity-table/composables/useEntityDeleteFlow.ts";
import { useDeleteCertificateMutation } from "@/pages/(app)/certificate/api/useDeleteCertificateMutation.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";

import { useCertificateCreateForm } from "./useCertificateCreateForm.ts";
import { useCertificatesList } from "./useCertificatesList.ts";
import { useCertificatesTableActions } from "./useCertificatesTableActions.ts";
import { useCertificatesTableHeaders } from "./useCertificateTableHeaders.ts";

export const useCertificatesOverview = () => {
    const { headers, cellFormatters } = useCertificatesTableHeaders();

    const list = useCertificatesList();

    const {
        mutateAsync: removeCertificate,
        error: deleteMutationError,
        isPending: deleteLoading,
    } = useDeleteCertificateMutation();
    const deleteError = computed(() =>
        toAppErrorOrUndefined(deleteMutationError.value),
    );

    const deleteFlow = useEntityDeleteFlow({
        remove: async (item) => {
            try {
                await removeCertificate(String(item.alias));
            } catch {
                /* empty */
            }
        },
        error: deleteError,
        loading: deleteLoading,
        contextLabel: "certificate",
        detailTextOf: (item) => String(item.alias ?? ""),
        onDeleteSuccess: list.reloadList,
    });

    const { getEmptyItem, getFormFields, handleUploadCertificate } =
        useCertificateCreateForm({ onSuccess: list.reloadList });

    const tableLoading = computed(
        () => list.loading.value || deleteFlow.deleteLoading.value,
    );

    const actions = useCertificatesTableActions({
        onDelete: deleteFlow.openDeleteDialog,
    });

    return {
        list: reactive({
            items: list.items,
            pageCount: list.pageCount,
            skippedRows: list.skippedRows,
            errors: list.errors,
            options: list.options,
            headers,
            cellFormatters,
            loading: tableLoading,
            actions,
            searchInputValue: list.searchInputValue,
            searchField: list.searchField,
            onSearch: list.onSearch,
            onClearSearch: list.onClearSearch,
            loadItems: list.loadItems,
        }),
        deleteFlow: reactive({
            dialogOpen: deleteFlow.deleteDialogOpen,
            detailText: deleteFlow.deleteDetailText,
            confirm: deleteFlow.confirmDelete,
        }),
        uploadForm: {
            getEmptyItem,
            getFormFields,
            handleUpload: handleUploadCertificate,
        },
    };
};

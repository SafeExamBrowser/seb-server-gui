import { computed } from "vue";

import type { GetExamAdministrationsData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { usePagedListData } from "@/components/widgets/entity-table/composables/usePagedListData.ts";
import { useUrlTableState } from "@/components/widgets/entity-table/composables/useUrlTableState.ts";
import { useExamsQuery } from "@/composables/useExamsQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { assignExamSelectPagingOptions } from "@/utils/table/tableUtils.ts";

import {
    EXAM_STATUS_FILTER_KEY,
    TYPE_FILTER_KEY,
    useExamFilters,
} from "./useExamFilters.ts";

export const useExamList = () => {
    const filterSections = useExamFilters();

    const {
        searchInputValue,
        searchField,
        selectedFilters,
        dateValue,
        dateTimestamp,
        options,
        loadItems,
        onSearch,
        onClearSearch,
        setFilters,
        clearAll,
        setDate,
    } = useUrlTableState(
        async () => {},
        [TYPE_FILTER_KEY, EXAM_STATUS_FILTER_KEY],
        "startDate",
    );

    const examsQuery = computed<GetExamAdministrationsData["query"]>(() => ({
        ...assignExamSelectPagingOptions(
            options.value,
            searchField.value,
            dateTimestamp.value,
            selectedFilters.value[TYPE_FILTER_KEY],
            selectedFilters.value[EXAM_STATUS_FILTER_KEY],
        ),
        active: true,
    }));

    const {
        data,
        isFetching,
        error: queryError,
        refetch,
    } = useExamsQuery(examsQuery);
    const error = computed(() => toAppErrorOrUndefined(queryError.value));

    const { items, pageCount, skippedRows, errors, reloadList } =
        usePagedListData({
            data,
            error,
            options,
            fetchData: async () => {
                await refetch();
            },
        });

    return {
        items,
        pageCount,
        skippedRows,
        loading: isFetching,
        errors,
        options,
        searchInputValue,
        searchField,
        selectedFilters,
        filterSections,
        dateValue,
        onSearch,
        onClearSearch,
        setFilters,
        clearAll,
        setDate,
        loadItems,
        reloadList,
    };
};

import { computed } from "vue";

import type { GetFinishedExamsPageData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { usePagedListData } from "@/components/widgets/entity-table/composables/usePagedListData.ts";
import { useUrlTableState } from "@/components/widgets/entity-table/composables/useUrlTableState.ts";
import { useFinishedExamsQuery } from "@/pages/(app)/analyze/api/useFinishedExamsQuery.ts";
import { useAnalyzeTableFilters } from "@/pages/(app)/analyze/composables/useAnalyzeTableFilters.ts";
import {
    EXAM_STATUS_FILTER_KEY,
    TYPE_FILTER_KEY,
} from "@/pages/(app)/exam/composables/useExamFilters.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { toExamListQuery } from "@/utils/table/tableUtils.ts";

export const useAnalyzeList = () => {
    const filterSections = useAnalyzeTableFilters();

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

    const finishedExamsQuery = computed<GetFinishedExamsPageData["query"]>(
        () => ({
            ...toExamListQuery({
                paging: options.value,
                quizName: searchField.value,
                startTimestamp: dateTimestamp.value ?? undefined,
                type: selectedFilters.value[TYPE_FILTER_KEY],
                status: selectedFilters.value[EXAM_STATUS_FILTER_KEY],
            }),
            active: true,
        }),
    );

    const {
        data,
        isFetching,
        error: queryError,
        refetch,
    } = useFinishedExamsQuery(finishedExamsQuery);
    const error = computed(() => toAppErrorOrUndefined(queryError.value));

    const { items, pageCount, skippedRows, errors } = usePagedListData({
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
    };
};

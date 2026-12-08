import { computed } from "vue";

import type { GetExamMonitoringsData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { usePagedListData } from "@/components/widgets/entity-table/composables/usePagedListData.ts";
import { useUrlTableState } from "@/components/widgets/entity-table/composables/useUrlTableState.ts";
import { EXAM_STATUS } from "@/models/exam.ts";
import { useRunningExamsQuery } from "@/pages/(app)/monitoring/api/useRunningExamsQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { toExamListQuery } from "@/utils/table/tableUtils.ts";

import {
    MONITORING_STATUS_FILTER_KEY,
    TYPE_FILTER_KEY,
    useMonitoringFilters,
} from "./useMonitoringFilters.ts";

const DEFAULT_STATUS = `${EXAM_STATUS.RUNNING},${EXAM_STATUS.TEST_RUN}`;

export const useMonitoringList = () => {
    const filterSections = useMonitoringFilters();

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
        [TYPE_FILTER_KEY, MONITORING_STATUS_FILTER_KEY],
        "startDate",
    );

    const runningExamsQuery = computed<GetExamMonitoringsData["query"]>(() =>
        toExamListQuery({
            paging: options.value,
            quizName: searchField.value,
            startTimestamp: dateTimestamp.value ?? undefined,
            type: selectedFilters.value[TYPE_FILTER_KEY],
            status:
                selectedFilters.value[MONITORING_STATUS_FILTER_KEY] ??
                DEFAULT_STATUS,
        }),
    );

    const {
        data,
        isFetching,
        error: queryError,
        refetch,
    } = useRunningExamsQuery(runningExamsQuery);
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

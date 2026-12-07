import { computed } from "vue";

import type { GetExamAdministrationsData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { usePagedListData } from "@/components/widgets/entity-table/composables/usePagedListData.ts";
import { useUrlTableState } from "@/components/widgets/entity-table/composables/useUrlTableState.ts";
import { useExamsQuery } from "@/composables/useExamsQuery.ts";
import { EXAM_STATUS } from "@/models/exam.ts";
import { useArchiveTableFilters } from "@/pages/(app)/archive/composables/useArchiveTableFilters.ts";
import {
    EXAM_STATUS_FILTER_KEY,
    TYPE_FILTER_KEY,
} from "@/pages/(app)/exam/composables/useExamFilters.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { toExamListQuery } from "@/utils/table/tableUtils.ts";

const ARCHIVE_STATUSES = `${EXAM_STATUS.ARCHIVED},${EXAM_STATUS.FINISHED},${EXAM_STATUS.RUNNING}`;

const toArchiveStatus = (status?: string) => {
    // if no selection, select all for archive context
    if (!status) {
        return ARCHIVE_STATUSES;
    }
    // if selected, make sure they are correct (no UP_COMING, TEST_RUN possible)
    if (
        status.includes(EXAM_STATUS.UP_COMING) ||
        status.includes(EXAM_STATUS.TEST_RUN)
    ) {
        return ARCHIVE_STATUSES;
    }
    return status;
};

export const useArchiveList = () => {
    const filterSections = useArchiveTableFilters();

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

    const archiveQuery = computed<GetExamAdministrationsData["query"]>(() =>
        toExamListQuery({
            paging: options.value,
            quizName: searchField.value,
            startTimestamp: dateTimestamp.value ?? undefined,
            type: selectedFilters.value[TYPE_FILTER_KEY],
            status: toArchiveStatus(
                selectedFilters.value[EXAM_STATUS_FILTER_KEY],
            ),
        }),
    );

    const {
        data,
        isFetching,
        error: queryError,
        refetch,
    } = useExamsQuery(archiveQuery);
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

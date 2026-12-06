import { computed, type Ref } from "vue";

import type { ServerTablePaging } from "@/models/types.ts";
import type { SkippedRow } from "@/models/types.ts";
import type { AppError } from "@/services/errors/types.ts";

type PagedResponse<T> = {
    content?: T[];
    number_of_pages?: number;
    // rows the GUI couldn't read (decodePage); legacy lists have none
    skipped?: SkippedRow[];
};

export const usePagedListData = <T>(config: {
    data: Ref<PagedResponse<T> | undefined>;
    error: Ref<AppError | undefined>;
    options: Ref<ServerTablePaging>;
    fetchData: () => Promise<void>;
}) => {
    const items = computed(() => config.data.value?.content ?? []);
    const pageCount = computed(() => config.data.value?.number_of_pages ?? 0);
    const skippedRows = computed(() => config.data.value?.skipped ?? []);
    const errors = computed(() =>
        config.error.value ? [config.error.value] : [],
    );

    const reloadList = async () => {
        await config.fetchData();

        const maxPage = Math.max(1, pageCount.value);

        if (config.options.value.page <= maxPage) {
            return;
        }

        config.options.value.page = maxPage;

        await config.fetchData();
    };

    return { items, pageCount, skippedRows, errors, reloadList };
};

import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getExtendedPageQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import type { GetExtendedPageData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getClientLogs } from "@/services/seb-server/monitoringService.ts";

export const useClientLogsQuery = (
    query: Readonly<Ref<GetExtendedPageData["query"]>>,
) =>
    useQuery({
        queryKey: computed(() =>
            getExtendedPageQueryKey({
                client: heySebServerClient,
                query: query.value,
            }),
        ),
        queryFn: () => getClientLogs(query.value),
        placeholderData: keepPreviousData,
    });

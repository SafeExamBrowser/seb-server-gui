import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getExamMonitoringsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import type { GetExamMonitoringsData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getRunningExams } from "@/services/seb-server/monitoringService.ts";

export const useRunningExamsQuery = (
    query: Readonly<Ref<GetExamMonitoringsData["query"]>>,
) =>
    useQuery({
        queryKey: computed(() =>
            getExamMonitoringsQueryKey({
                client: heySebServerClient,
                query: query.value,
            }),
        ),
        queryFn: () => getRunningExams(query.value),
        placeholderData: keepPreviousData,
    });

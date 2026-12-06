import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getFinishedExamsPageQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import type { GetFinishedExamsPageData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getFinishedExams } from "@/services/seb-server/monitoringService.ts";

export const useFinishedExamsQuery = (
    query: Readonly<Ref<GetFinishedExamsPageData["query"]>>,
) =>
    useQuery({
        queryKey: computed(() =>
            getFinishedExamsPageQueryKey({
                client: heySebServerClient,
                query: query.value,
            }),
        ),
        queryFn: () => getFinishedExams(query.value),
        placeholderData: keepPreviousData,
    });

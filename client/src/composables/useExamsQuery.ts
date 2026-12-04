import { keepPreviousData, useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getExamAdministrationsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import type { GetExamAdministrationsData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getExams } from "@/services/seb-server/examService.ts";

export const useExamsQuery = (
    query: Readonly<Ref<GetExamAdministrationsData["query"]>>,
) =>
    useQuery({
        queryKey: computed(() =>
            getExamAdministrationsQueryKey({
                client: heySebServerClient,
                query: query.value,
            }),
        ),
        queryFn: () => getExams(query.value),
        placeholderData: keepPreviousData,
    });

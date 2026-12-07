import { useQuery } from "@tanstack/vue-query";

import { getIndicatorsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    examIndicatorsListQuery,
    getExamIndicators,
} from "@/services/seb-server/indicatorService.ts";

export const useExamIndicatorsQuery = (examId: number) =>
    useQuery({
        queryKey: getIndicatorsQueryKey({
            client: heySebServerClient,
            query: examIndicatorsListQuery(examId),
        }),
        queryFn: () => getExamIndicators(examId),
    });

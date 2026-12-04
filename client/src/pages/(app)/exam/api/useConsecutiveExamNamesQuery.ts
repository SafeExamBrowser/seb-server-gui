import { useQuery } from "@tanstack/vue-query";

import { getExamKeysForFollowupQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getConsecutiveExamNames } from "@/services/seb-server/examService.ts";

export const useConsecutiveExamNamesQuery = (examId: number) =>
    useQuery({
        queryKey: getExamKeysForFollowupQueryKey({
            client: heySebServerClient,
            path: { modelId: examId },
        }),
        queryFn: () => getConsecutiveExamNames(examId),
    });

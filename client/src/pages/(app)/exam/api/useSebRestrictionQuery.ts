import { useQuery } from "@tanstack/vue-query";

import { getSebRestrictionQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getSebRestriction } from "@/services/seb-server/examService.ts";

export const sebRestrictionQueryKey = (examId: number) =>
    getSebRestrictionQueryKey({
        client: heySebServerClient,
        path: { modelId: examId },
    });

export const useSebRestrictionQuery = (examId: number) =>
    useQuery({
        queryKey: sebRestrictionQueryKey(examId),
        queryFn: () => getSebRestriction(examId),
    });

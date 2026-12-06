import { type QueryClient, useQuery } from "@tanstack/vue-query";

import { getSebRestrictionQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { examQueryKey } from "@/composables/useExamQuery.ts";
import { getSebRestriction } from "@/services/seb-server/examService.ts";

import { sebLockQueryKey } from "./useSebLockQuery.ts";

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

// The SEB lock applies the saved SEB restriction, a save applies it again when the lock is on, and the
// exam keeps both. A failed write may have changed them too, so the writes reload them either way.
export const invalidateAfterSebRestrictionWrite = (
    queryClient: QueryClient,
    examId: number,
) =>
    Promise.all([
        queryClient.invalidateQueries({ queryKey: sebLockQueryKey(examId) }),
        queryClient.invalidateQueries({
            queryKey: sebRestrictionQueryKey(examId),
        }),
        queryClient.invalidateQueries({ queryKey: examQueryKey(examId) }),
    ]);

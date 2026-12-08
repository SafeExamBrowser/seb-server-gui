import { type QueryClient, useQuery } from "@tanstack/vue-query";

import { getSecurityKeyEntriesQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getAppSignatureKeyGrants } from "@/services/seb-server/examService.ts";

const appSignatureKeyGrantsQueryKey = (examId: number) =>
    getSecurityKeyEntriesQueryKey({
        client: heySebServerClient,
        path: { parentModelId: examId },
    });

export const useAppSignatureKeyGrantsQuery = (examId: number) =>
    useQuery({
        queryKey: appSignatureKeyGrantsQueryKey(examId),
        queryFn: () => getAppSignatureKeyGrants(examId),
    });

// the keys come from the connections, so a grant or its removal changes only the grants
export const invalidateAfterAppSignatureKeyGrantWrite = (
    queryClient: QueryClient,
    examId: number,
) =>
    queryClient.invalidateQueries({
        queryKey: appSignatureKeyGrantsQueryKey(examId),
    });

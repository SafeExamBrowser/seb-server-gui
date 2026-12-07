import { useQuery } from "@tanstack/vue-query";

import { getAppSignatureKeyInfoQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getAppSignatureKeys } from "@/services/seb-server/examService.ts";

export const useAppSignatureKeysQuery = (examId: number) =>
    useQuery({
        queryKey: getAppSignatureKeyInfoQueryKey({
            client: heySebServerClient,
            path: { parentModelId: examId },
        }),
        queryFn: () => getAppSignatureKeys(examId),
    });

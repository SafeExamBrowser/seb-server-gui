import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getActiveSebClientsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getActiveSebClientCount } from "@/services/seb-server/examService.ts";

export const useActiveSebClientCountQuery = (examId: Readonly<Ref<number>>) =>
    useQuery({
        queryKey: computed(() =>
            getActiveSebClientsQueryKey({
                client: heySebServerClient,
                path: { modelId: examId.value },
            }),
        ),
        queryFn: () => getActiveSebClientCount(examId.value),
    });

import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { checkSebRestrictionQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { isSebLockApplied } from "@/services/seb-server/examService.ts";

export const sebLockQueryKey = (examId?: number) =>
    checkSebRestrictionQueryKey({
        client: heySebServerClient,
        path: { modelId: examId ?? 0 },
    });

export const useSebLockQuery = (examId: Readonly<Ref<number | undefined>>) =>
    useQuery({
        queryKey: computed(() => sebLockQueryKey(examId.value)),
        queryFn: () => {
            const id = examId.value;
            if (id === undefined) {
                throw new Error("Exam id is missing");
            }
            return isSebLockApplied(id);
        },
        enabled: computed(() => examId.value !== undefined),
    });

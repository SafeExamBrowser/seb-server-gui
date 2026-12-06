import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { checkSebRestrictionQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { isSebLockApplied } from "@/services/seb-server/examService.ts";

const disabledSebLockQueryKey = ["checkSebRestriction", "disabled"];

export const sebLockQueryKey = (examId: number) =>
    checkSebRestrictionQueryKey({
        client: heySebServerClient,
        path: { modelId: examId },
    });

export const useSebLockQuery = (examId: Readonly<Ref<number | undefined>>) =>
    useQuery({
        queryKey: computed(() =>
            examId.value === undefined
                ? disabledSebLockQueryKey
                : sebLockQueryKey(examId.value),
        ),
        queryFn: () => {
            if (examId.value === undefined) {
                throw new Error("unreachable: enabled guards the exam id");
            }
            return isSebLockApplied(examId.value);
        },
        enabled: computed(() => examId.value !== undefined),
    });

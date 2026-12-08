import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getExamConfigMappingsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getExamConfigMapping } from "@/services/seb-server/examService.ts";

export const examConfigMappingQueryKey = (examId?: number) =>
    getExamConfigMappingsQueryKey({
        client: heySebServerClient,
        path: { modelId: examId ?? 0 },
    });

export const useExamConfigMappingQuery = (
    examId: Readonly<Ref<number | undefined>>,
) =>
    useQuery({
        queryKey: computed(() => examConfigMappingQueryKey(examId.value)),
        queryFn: () => {
            const id = examId.value;
            if (id === undefined) {
                throw new Error("Exam id is missing");
            }
            return getExamConfigMapping(id);
        },
        enabled: computed(() => examId.value !== undefined),
    });

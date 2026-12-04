import { queryOptions, useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getExamAdministrationByIdQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getExamById } from "@/services/seb-server/examService.ts";

export const examQueryKey = (examId?: number) =>
    getExamAdministrationByIdQueryKey({
        client: heySebServerClient,
        path: { modelId: String(examId ?? "") },
    });

// for loaders outside a component, e.g. queryClient.fetchQuery(examQueryOptions(examId))
export const examQueryOptions = (examId: number) =>
    queryOptions({
        queryKey: examQueryKey(examId),
        queryFn: () => getExamById(examId),
    });

export const useExamQuery = (examId: Readonly<Ref<number | undefined>>) =>
    useQuery({
        queryKey: computed(() => examQueryKey(examId.value)),
        queryFn: () => {
            const id = examId.value;
            if (id === undefined) {
                throw new Error("Exam id is missing");
            }
            return getExamById(id);
        },
        enabled: computed(() => examId.value !== undefined),
    });

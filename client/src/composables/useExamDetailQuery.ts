import { type QueryClient, useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { examQueryKey } from "@/composables/useExamQuery.ts";
import type { Exam } from "@/models/exam.ts";
import type { EntityRead } from "@/models/invalidValue.ts";
import { readExamById } from "@/services/seb-server/examService.ts";

// Monitoring reads the same exam with the old decoding (useExamQuery), so the exam detail keeps its
// read apart. Invalidating examQueryKey reaches both.
export const examDetailQueryKey = (examId?: number) => [
    ...examQueryKey(examId),
    "detail",
];

export const useExamDetailQuery = (examId: Readonly<Ref<number | undefined>>) =>
    useQuery({
        queryKey: computed(() => examDetailQueryKey(examId.value)),
        queryFn: () => {
            const id = examId.value;
            if (id === undefined) {
                throw new Error("Exam id is missing");
            }
            return readExamById(id);
        },
        enabled: computed(() => examId.value !== undefined),
    });

// A mutation answers with the exam: the detail page shows it, and monitoring reads it again.
export const setExamDetail = (
    queryClient: QueryClient,
    examId: number,
    read: EntityRead<Exam>,
) => {
    queryClient.setQueryData(examDetailQueryKey(examId), read);
    void queryClient.invalidateQueries({
        queryKey: examQueryKey(examId),
        exact: true,
    });
};

import { useMutation, useQueryClient } from "@tanstack/vue-query";

import type { ExamConfigurationMap } from "@/models/examConfigurationMap.ts";
import { editExamConfigMapping } from "@/services/seb-server/examService.ts";

import { examConfigMappingQueryKey } from "./useExamConfigMappingQuery.ts";

export const useEditExamConfigMappingMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (mapping: ExamConfigurationMap) =>
            editExamConfigMapping(mapping),
        onSuccess: (mapping) => {
            queryClient.setQueryData(
                examConfigMappingQueryKey(mapping.examId),
                mapping,
            );
        },
    });
};

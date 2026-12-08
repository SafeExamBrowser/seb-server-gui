import { useMutation, useQueryClient } from "@tanstack/vue-query";

import {
    getInstitutionInfoQueryKey,
    getInstitutionsQueryKey,
} from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { deleteInstitution } from "@/services/seb-server/institutionService.ts";

export const useDeleteInstitutionMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (modelId: string) => deleteInstitution(modelId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: getInstitutionsQueryKey({
                    client: heySebServerClient,
                }),
            });
            void queryClient.invalidateQueries({
                queryKey: getInstitutionInfoQueryKey({
                    client: heySebServerClient,
                }),
            });
        },
    });
};

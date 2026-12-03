import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { computed } from "vue";

import {
    getInstitutionInfoQueryKey,
    getInstitutionsQueryKey,
} from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { InstitutionPage } from "@/models/institution.ts";
import {
    activateInstitution,
    deactivateInstitution,
} from "@/services/seb-server/institutionService.ts";

const listKey = () => getInstitutionsQueryKey({ client: heySebServerClient });
const infoKey = () =>
    getInstitutionInfoQueryKey({ client: heySebServerClient });

const flipActiveInList =
    (modelId: string, isActive: boolean) =>
    (page: InstitutionPage | undefined): InstitutionPage | undefined =>
        page
            ? {
                  ...page,
                  content: page.content?.map((institution) =>
                      String(institution.id) === modelId
                          ? { ...institution, active: isActive }
                          : institution,
                  ),
              }
            : page;

export const useToggleInstitutionStatusMutation = () => {
    const queryClient = useQueryClient();

    const activate = useMutation({
        mutationFn: (modelId: string) => activateInstitution(modelId),
        onSuccess: (_data, modelId) => {
            queryClient.setQueriesData<InstitutionPage>(
                { queryKey: listKey() },
                flipActiveInList(modelId, true),
            );
            void queryClient.invalidateQueries({ queryKey: listKey() });
            void queryClient.invalidateQueries({ queryKey: infoKey() });
        },
    });

    const deactivate = useMutation({
        mutationFn: (modelId: string) => deactivateInstitution(modelId),
        onSuccess: (_data, modelId) => {
            queryClient.setQueriesData<InstitutionPage>(
                { queryKey: listKey() },
                flipActiveInList(modelId, false),
            );
            void queryClient.invalidateQueries({ queryKey: listKey() });
            void queryClient.invalidateQueries({ queryKey: infoKey() });
        },
    });

    const changeInstitutionStatus = (
        modelId: string,
        isCurrentlyActive: boolean,
    ) => {
        activate.reset();
        deactivate.reset();
        const mutation = isCurrentlyActive ? deactivate : activate;
        return mutation.mutateAsync(modelId);
    };

    return {
        changeInstitutionStatus,
        isPending: computed(
            () => activate.isPending.value || deactivate.isPending.value,
        ),
        error: computed(
            () => activate.error.value ?? deactivate.error.value ?? undefined,
        ),
    };
};

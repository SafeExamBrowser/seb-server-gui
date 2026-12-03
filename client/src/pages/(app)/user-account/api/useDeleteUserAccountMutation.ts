import { useMutation, useQueryClient } from "@tanstack/vue-query";

import { getUserAccountsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { UserAccountPage } from "@/models/userAccount.ts";
import { deleteUserAccount } from "@/services/seb-server/userAccountService.ts";

const listKey = () => getUserAccountsQueryKey({ client: heySebServerClient });

export const useDeleteUserAccountMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (uuid: string) => deleteUserAccount(uuid),
        onSuccess: (_data, uuid) => {
            queryClient.setQueriesData<UserAccountPage>(
                { queryKey: listKey() },
                (page) =>
                    page
                        ? {
                              ...page,
                              content: page.content?.filter(
                                  (account) => account.uuid !== uuid,
                              ),
                          }
                        : page,
            );
            void queryClient.invalidateQueries({ queryKey: listKey() });
        },
    });
};

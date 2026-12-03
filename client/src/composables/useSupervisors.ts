import { useQuery } from "@tanstack/vue-query";
import { computed } from "vue";

import { getUserAccountSupervisorsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { useCurrentUserQuery } from "@/composables/useCurrentUser";
import { getUserAccountSupervisors } from "@/services/seb-server/userAccountService";

export const useSupervisors = () => {
    const { data: currentUser } = useCurrentUserQuery();
    const query = computed(() => ({
        institutionId: currentUser.value?.institutionId,
    }));

    return useQuery({
        queryKey: computed(() =>
            getUserAccountSupervisorsQueryKey({
                client: heySebServerClient,
                query: query.value,
            }),
        ),
        queryFn: () => getUserAccountSupervisors(query.value),
        enabled: computed(() => currentUser.value !== undefined),
    });
};

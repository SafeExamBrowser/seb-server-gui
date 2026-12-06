import { useQuery } from "@tanstack/vue-query";
import type { Ref } from "vue";

import { getActiveSebClientConfigsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getActiveConnectionConfigurations } from "@/services/seb-server/connectionConfigurationService.ts";

export const useActiveConnectionConfigurationsQuery = (
    enabled: Readonly<Ref<boolean>>,
) =>
    useQuery({
        queryKey: getActiveSebClientConfigsQueryKey({
            client: heySebServerClient,
        }),
        queryFn: () => getActiveConnectionConfigurations(),
        enabled,
    });

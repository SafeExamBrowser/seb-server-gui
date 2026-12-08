import { useQuery } from "@tanstack/vue-query";
import type { Ref } from "vue";

import { getActiveSebClientConfigsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getActiveConnectionConfigurations } from "@/services/seb-server/connectionConfigurationService.ts";

// The download dialog offers every active connection configuration, so ask for the backend's maximum
// page size (`sebserver.webservice.api.pagination.maxPageSize`, default 500) instead of its default 10.
const ALL_CONFIGURATIONS_PAGE_SIZE = 500;
const query = { page_size: ALL_CONFIGURATIONS_PAGE_SIZE };

export const useActiveConnectionConfigurationsQuery = (
    enabled: Readonly<Ref<boolean>>,
) =>
    useQuery({
        queryKey: getActiveSebClientConfigsQueryKey({
            client: heySebServerClient,
            query,
        }),
        queryFn: () => getActiveConnectionConfigurations(query),
        enabled,
    });

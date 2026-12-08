import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getClientConnectionsByIdsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getClientConnections } from "@/services/seb-server/clientConnectionService.ts";

export const useClientConnectionsQuery = (ids: Readonly<Ref<number[]>>) =>
    useQuery({
        queryKey: computed(() =>
            getClientConnectionsByIdsQueryKey({
                client: heySebServerClient,
                query: { modelIds: ids.value.join(",") },
            }),
        ),
        queryFn: () => getClientConnections(ids.value),
        enabled: computed(() => ids.value.length > 0),
    });

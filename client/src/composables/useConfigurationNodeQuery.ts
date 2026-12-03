import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getConfigurationNodeByIdQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getConfigurationNode } from "@/services/seb-server/configurationNodeService.ts";

export const useConfigurationNodeQuery = (
    configurationNodeId: Readonly<Ref<number | undefined>>,
) =>
    useQuery({
        queryKey: computed(() =>
            getConfigurationNodeByIdQueryKey({
                client: heySebServerClient,
                path: { modelId: String(configurationNodeId.value ?? "") },
            }),
        ),
        queryFn: () => {
            const id = configurationNodeId.value;
            if (id === undefined) {
                throw new Error("Configuration node id is missing");
            }
            return getConfigurationNode(id);
        },
        enabled: computed(() => configurationNodeId.value !== undefined),
    });

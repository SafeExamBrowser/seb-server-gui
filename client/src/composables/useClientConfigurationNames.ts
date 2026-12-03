import { useQuery } from "@tanstack/vue-query";

import { getSebClientConfigNamesQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getConnectionConfigurationNames } from "@/services/seb-server/connectionConfigurationService.ts";

const query = { active: true };

export const useClientConfigurationNames = () =>
    useQuery({
        queryKey: getSebClientConfigNamesQueryKey({
            client: heySebServerClient,
            query,
        }),
        queryFn: () => getConnectionConfigurationNames(query),
    });

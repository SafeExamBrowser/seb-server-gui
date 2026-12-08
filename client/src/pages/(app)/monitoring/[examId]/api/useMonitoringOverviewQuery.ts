import { useQuery } from "@tanstack/vue-query";
import type { MaybeRef } from "vue";

import { getOverviewDataQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getMonitoringOverview } from "@/services/seb-server/monitoringService.ts";

export const MONITORING_OVERVIEW_REFRESH_INTERVAL = 5000;
export const CLIENTS_PAGE_OVERVIEW_REFRESH_INTERVAL = 10000;

export const monitoringOverviewQueryKey = (examId: number) =>
    getOverviewDataQueryKey({
        client: heySebServerClient,
        path: { modelId: examId },
    });

// The overview stays live while the tab is hidden. A refetch doesn't start while the last one is still
// running, so an unresponsive backend doesn't get more and more calls.
export const useMonitoringOverviewQuery = (
    examId: number,
    {
        enabled = true,
        refetchInterval = MONITORING_OVERVIEW_REFRESH_INTERVAL,
    }: { enabled?: MaybeRef<boolean>; refetchInterval?: number } = {},
) =>
    useQuery({
        queryKey: monitoringOverviewQueryKey(examId),
        queryFn: () => getMonitoringOverview(examId),
        enabled,
        refetchInterval,
        refetchIntervalInBackground: true,
    });

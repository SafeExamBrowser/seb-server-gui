import {
    keepPreviousData,
    type QueryClient,
    useQuery,
} from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { getMonitoringExamListDataQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type {
    ClientActionTarget,
    MonitoringClients,
    MonitoringClientsFilter,
} from "@/models/monitoringConnection.ts";
import { invalidateClientDetailPages } from "@/pages/(app)/monitoring/[examId]/client/[connectionToken]/api/useSingleConnectionQuery.ts";
import { getMonitoringClients } from "@/services/seb-server/monitoringService.ts";

import { monitoringOverviewQueryKey } from "./useMonitoringOverviewQuery.ts";

const MONITORING_CLIENTS_REFRESH_INTERVAL = 2000;

// without a filter, the key matches the lists of every filter
export const monitoringClientsQueryKey = (
    examId: number,
    filter?: MonitoringClientsFilter,
) =>
    getMonitoringExamListDataQueryKey({
        client: heySebServerClient,
        path: { modelId: examId },
        headers: filter,
    });

// The clients table stays live while the tab is hidden. A refetch doesn't start while the last one
// is still running, so an unresponsive backend doesn't get more and more calls.
export const useMonitoringClientsQuery = (
    examId: number,
    filter: Readonly<Ref<MonitoringClientsFilter>>,
) =>
    useQuery({
        queryKey: computed(() =>
            monitoringClientsQueryKey(examId, filter.value),
        ),
        // the clients the list already holds keep their static data
        queryFn: ({ client: queryClient, queryKey }) =>
            getMonitoringClients(
                examId,
                filter.value,
                queryClient.getQueryData<MonitoringClients>(queryKey)?.clients,
            ),
        placeholderData: keepPreviousData,
        refetchInterval: MONITORING_CLIENTS_REFRESH_INTERVAL,
        refetchIntervalInBackground: true,
    });

// An action on clients (an instruction, unlocking their screens, disabling their connections,
// confirming a notification) changes what the clients table and the overview's counts show.
export const invalidateMonitoringClientsAndOverview = (
    queryClient: QueryClient,
    examId: number,
) =>
    Promise.all([
        queryClient.invalidateQueries({
            queryKey: monitoringClientsQueryKey(examId),
        }),
        queryClient.invalidateQueries({
            queryKey: monitoringOverviewQueryKey(examId),
        }),
    ]);

export const invalidateClientActionTargets = (
    queryClient: QueryClient,
    target: ClientActionTarget,
) =>
    Promise.all([
        invalidateMonitoringClientsAndOverview(queryClient, target.examId),
        invalidateClientDetailPages(queryClient, target),
    ]);

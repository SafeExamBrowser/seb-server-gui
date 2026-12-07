import { type QueryClient, useQuery } from "@tanstack/vue-query";

import { getConnectionDataForSingleConnectionQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import type { ClientActionTarget } from "@/models/monitoringConnection.ts";
import { getSingleConnection } from "@/services/seb-server/monitoringService.ts";

import { pendingNotificationsQueryKey } from "./usePendingNotificationsQuery.ts";

const SINGLE_CONNECTION_REFRESH_INTERVAL = 5000;

export const singleConnectionQueryKey = (
    examId: number,
    connectionToken: string,
) =>
    getConnectionDataForSingleConnectionQueryKey({
        client: heySebServerClient,
        path: { parentModelId: examId, SEBConnectionToken: connectionToken },
    });

// The detail page stays live while the tab is hidden. A refetch doesn't start while the last one is
// still running, so an unresponsive backend doesn't get more and more calls.
export const useSingleConnectionQuery = (
    examId: number,
    connectionToken: string,
) =>
    useQuery({
        queryKey: singleConnectionQueryKey(examId, connectionToken),
        queryFn: () => getSingleConnection(examId, connectionToken),
        refetchInterval: SINGLE_CONNECTION_REFRESH_INTERVAL,
        refetchIntervalInBackground: true,
    });

export const invalidateClientDetailPages = (
    queryClient: QueryClient,
    { examId, connectionTokens }: ClientActionTarget,
) =>
    Promise.all(
        connectionTokens.flatMap((connectionToken) => [
            queryClient.invalidateQueries({
                queryKey: singleConnectionQueryKey(examId, connectionToken),
            }),
            queryClient.invalidateQueries({
                queryKey: pendingNotificationsQueryKey(examId, connectionToken),
            }),
        ]),
    );

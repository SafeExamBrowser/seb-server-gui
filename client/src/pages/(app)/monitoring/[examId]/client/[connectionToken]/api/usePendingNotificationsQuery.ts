import { useQuery } from "@tanstack/vue-query";

import { pendingNotificationsQueryKey as pendingNotificationsSdkQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getPendingNotifications } from "@/services/seb-server/monitoringService.ts";

const PENDING_NOTIFICATIONS_REFRESH_INTERVAL = 5000;

export const pendingNotificationsQueryKey = (
    examId: number,
    connectionToken: string,
) =>
    pendingNotificationsSdkQueryKey({
        client: heySebServerClient,
        path: { parentModelId: examId, SEBConnectionToken: connectionToken },
    });

export const usePendingNotificationsQuery = (
    examId: number,
    connectionToken: string,
) =>
    useQuery({
        queryKey: pendingNotificationsQueryKey(examId, connectionToken),
        queryFn: () => getPendingNotifications(examId, connectionToken),
        refetchInterval: PENDING_NOTIFICATIONS_REFRESH_INTERVAL,
        refetchIntervalInBackground: true,
    });

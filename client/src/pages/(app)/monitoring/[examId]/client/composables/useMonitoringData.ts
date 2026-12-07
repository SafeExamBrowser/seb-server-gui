import { examClientGroupsQueryOptions } from "@/composables/useExamClientGroupsQuery.ts";
import { queryClient } from "@/services/http/queryClient.ts";
import { useMonitoringStore } from "@/stores/seb-server/monitoringStore.ts";

export async function getClientGroups(examId: string) {
    const clientGroupsPage = await queryClient.fetchQuery(
        examClientGroupsQueryOptions(Number(examId)),
    );

    useMonitoringStore().clientGroups = clientGroupsPage.content ?? [];
}

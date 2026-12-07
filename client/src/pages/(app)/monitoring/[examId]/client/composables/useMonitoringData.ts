import { examClientGroupsQueryOptions } from "@/composables/useExamClientGroupsQuery.ts";
import { queryClient } from "@/services/http/queryClient.ts";

// a lookup: a group the GUI can't read has no chip (the read reports it)
export async function getClientGroups(examId: string) {
    const clientGroupsPage = await queryClient.fetchQuery(
        examClientGroupsQueryOptions(Number(examId)),
    );

    return clientGroupsPage.content ?? [];
}

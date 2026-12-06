import { type QueryClient, queryOptions, useQuery } from "@tanstack/vue-query";

import { getClientGroupsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { examQueryKey } from "@/composables/useExamQuery.ts";
import {
    EXAM_CLIENT_GROUPS_PAGE_SIZE,
    getExamClientGroups,
} from "@/services/seb-server/examClientGroupService.ts";

export const examClientGroupsQueryKey = (examId: number) =>
    getClientGroupsQueryKey({
        client: heySebServerClient,
        query: { examId, page_size: EXAM_CLIENT_GROUPS_PAGE_SIZE },
    });

// for loaders outside a component, e.g. queryClient.fetchQuery(examClientGroupsQueryOptions(examId))
export const examClientGroupsQueryOptions = (examId: number) =>
    queryOptions({
        queryKey: examClientGroupsQueryKey(examId),
        queryFn: () => getExamClientGroups(examId),
    });

export const useExamClientGroupsQuery = (examId: number) =>
    useQuery(examClientGroupsQueryOptions(examId));

// A group write also changes the exam's screen proctoring attributes (the groups selection, the
// fallback group name), so it reloads the exam as well.
export const invalidateAfterClientGroupWrite = (
    queryClient: QueryClient,
    examId: number,
) =>
    Promise.all([
        queryClient.invalidateQueries({
            queryKey: examClientGroupsQueryKey(examId),
        }),
        queryClient.invalidateQueries({ queryKey: examQueryKey(examId) }),
    ]);

import { type QueryClient, queryOptions, useQuery } from "@tanstack/vue-query";

import { getClientGroupsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { examQueryKey } from "@/composables/useExamQuery.ts";
import {
    examClientGroupsListQuery,
    getExamClientGroups,
} from "@/services/seb-server/examClientGroupService.ts";

export const examClientGroupsQueryKey = (examId: number) =>
    getClientGroupsQueryKey({
        client: heySebServerClient,
        query: examClientGroupsListQuery(examId),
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
// fallback group name), and switching screen proctoring changes the groups' screen-proctored flags,
// so both reload the exam and its groups.
export const invalidateExamAndClientGroups = (
    queryClient: QueryClient,
    examId: number,
) =>
    Promise.all([
        queryClient.invalidateQueries({
            queryKey: examClientGroupsQueryKey(examId),
        }),
        queryClient.invalidateQueries({ queryKey: examQueryKey(examId) }),
    ]);

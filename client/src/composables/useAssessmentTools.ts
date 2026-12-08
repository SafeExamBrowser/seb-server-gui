import { useQuery } from "@tanstack/vue-query";

import { getActiveLmsSetupsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getActiveAssessmentTools } from "@/services/seb-server/assessmentToolService.ts";

const ALL_TOOLS_PAGE_SIZE = 500;
const query = { page_size: ALL_TOOLS_PAGE_SIZE };

// Spread like useExamTemplateNames: an explicit `undefined` key would overwrite the query
// client's default instead of falling back to it.
export const useAssessmentTools = (options?: {
    refetchOnWindowFocus?: boolean;
    refetchOnReconnect?: boolean;
}) =>
    useQuery({
        queryKey: getActiveLmsSetupsQueryKey({
            client: heySebServerClient,
            query,
        }),
        queryFn: () => getActiveAssessmentTools(query),
        ...options,
    });

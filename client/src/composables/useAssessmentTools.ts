import { useQuery } from "@tanstack/vue-query";

import { getActiveLmsSetupsQueryKey } from "@/api/seb-server/generated/hey-api/@tanstack/vue-query.gen.ts";
import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { getActiveAssessmentTools } from "@/services/seb-server/assessmentToolService.ts";

const ALL_TOOLS_PAGE_SIZE = 500;
const query = { page_size: ALL_TOOLS_PAGE_SIZE };

export const useAssessmentTools = () =>
    useQuery({
        queryKey: getActiveLmsSetupsQueryKey({
            client: heySebServerClient,
            query,
        }),
        queryFn: () => getActiveAssessmentTools(query),
    });

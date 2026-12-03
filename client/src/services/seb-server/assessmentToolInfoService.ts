import type { AssessmentTool } from "@/models/seb-server/assessmentTool.ts";
import * as apiService from "@/services/apiService";

// The cross-domain assessment-tool (LMS setup) lookup still consumed by the not-yet-migrated
// exam domain (SEB lock). Kept on the legacy apiService boundary until that domain migrates
// (directive principle 8); the assessment-tool domain's own surface uses the generated SDK via
// assessmentToolService.ts.
const baseUrl = "/lms-setup" as const;

export const getAssessmentTool = async (id: number): Promise<AssessmentTool> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${id}`,
            options: { _authType: "seb" },
        })
    ).data;

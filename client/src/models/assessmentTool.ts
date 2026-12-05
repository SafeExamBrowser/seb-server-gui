import { z } from "zod";

import {
    zLmsSetup,
    zLmsSetupError,
    zLmsSetupTestResult,
    zPageLmsSetup,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { requiredInt, tolerantEnum } from "@/models/codecs.ts";
import type { DecodedPage } from "@/models/types.ts";

// The generated id / institutionId are optional (server-assigned on create).
const requiredId = requiredInt(
    zLmsSetup.shape.id,
    "Assessment tool response is missing its id",
);

const requiredInstitutionId = requiredInt(
    zLmsSetup.shape.institutionId,
    "Assessment tool response is missing its institution id",
);

// Read model: keep the fields the app uses. `updateTime` is an epoch millis audit value;
// `connectionId`/`integrationActive` are server-managed. The write-only secrets are read
// back as hash-presence indicators.
export const assessmentToolSchema = zLmsSetup
    .pick({
        name: true,
        lmsType: true,
        lmsClientname: true,
        lmsClientsecret: true,
        lmsUrl: true,
        lmsRestApiToken: true,
        lmsProxyHost: true,
        lmsProxyPort: true,
        lmsProxyAuthUsername: true,
        lmsProxyAuthSecret: true,
        active: true,
        updateTime: true,
        connectionId: true,
        integrationActive: true,
    })
    .extend({
        id: requiredId,
        institutionId: requiredInstitutionId,
        lmsType: tolerantEnum(zLmsSetup.shape.lmsType),
    });
export type AssessmentTool = z.infer<typeof assessmentToolSchema>;

export const assessmentToolPageSchema = zPageLmsSetup
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(assessmentToolSchema).optional(),
    });
export type AssessmentToolPage = DecodedPage<
    z.infer<typeof assessmentToolPageSchema>
>;

// Create/edit body is the LmsSetup entity (T == M). Pick the writable fields;
// server-managed id/active/updateTime/connectionId are assigned server-side and excluded
// from create. institutionId is optional on the wire but the form provides it.
export const assessmentToolCreateSchema = zLmsSetup.pick({
    institutionId: true,
    name: true,
    lmsType: true,
    lmsUrl: true,
    lmsClientname: true,
    lmsClientsecret: true,
    lmsRestApiToken: true,
    lmsProxyHost: true,
    lmsProxyPort: true,
    lmsProxyAuthUsername: true,
    lmsProxyAuthSecret: true,
});
export type AssessmentToolCreateRequest = z.infer<
    typeof assessmentToolCreateSchema
>;

// Derived from the generated enum so the value set can't drift from the backend.
export const LMS_TYPES = assessmentToolCreateSchema.shape.lmsType.options;

// Edit is a JSON PUT of the full entity: the create body plus the persisted id and
// the institution it belongs to.
export const assessmentToolEditSchema = assessmentToolCreateSchema.extend({
    id: z.int(),
    institutionId: z.int(),
});
export type AssessmentToolEditRequest = z.infer<
    typeof assessmentToolEditSchema
>;

export const assessmentToolTestResultSchema = zLmsSetupTestResult.extend({
    lmsType: tolerantEnum(
        zLmsSetupTestResult.shape.lmsType.unwrap(),
    ).optional(),
    errors: z
        .array(
            zLmsSetupError.extend({
                errorType: tolerantEnum(
                    zLmsSetupError.shape.errorType.unwrap(),
                ).optional(),
            }),
        )
        .optional(),
});
export const LMS_SETUP_ERROR_TYPES =
    zLmsSetupError.shape.errorType.unwrap().options;
export type AssessmentToolTestResult = z.infer<
    typeof assessmentToolTestResultSchema
>;

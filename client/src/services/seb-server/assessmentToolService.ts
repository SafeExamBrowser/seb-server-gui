import {
    activateLmsSetup as activateLmsSetupSdk,
    createLmsSetup as createLmsSetupSdk,
    deactivateLmsSetup as deactivateLmsSetupSdk,
    deleteLmsSetup as deleteLmsSetupSdk,
    editLmsSetup as editLmsSetupSdk,
    getActiveLmsSetups as getActiveLmsSetupsSdk,
    getLmsSetupById as getLmsSetupByIdSdk,
    getLmsSetups as getLmsSetupsSdk,
    testLms as testLmsSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type {
    GetActiveLmsSetupsData,
    GetLmsSetupsData,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type AssessmentTool,
    type AssessmentToolCreateRequest,
    assessmentToolCreateSchema,
    type AssessmentToolEditRequest,
    assessmentToolEditSchema,
    type AssessmentToolPage,
    assessmentToolPageSchema,
    assessmentToolSchema,
    type AssessmentToolTestResult,
    assessmentToolTestResultSchema,
} from "@/models/assessmentTool.ts";
import { throwOnEntityProcessingErrors } from "@/services/errors/entityProcessingReport.ts";
import {
    decodePage,
    decodeWire,
    encodeWire,
} from "@/services/errors/wireCodec.ts";

export const getAssessmentTools = (
    query?: GetLmsSetupsData["query"],
): Promise<AssessmentToolPage> =>
    getLmsSetupsSdk({ client, query }).then(({ data, config }) =>
        decodePage(assessmentToolPageSchema, data, config),
    );

export const getActiveAssessmentTools = (
    query?: GetActiveLmsSetupsData["query"],
): Promise<AssessmentTool[]> =>
    getActiveLmsSetupsSdk({ client, query }).then(
        ({ data, config }) =>
            decodePage(assessmentToolPageSchema, data, config).content ?? [],
    );

export const getAssessmentToolById = (
    modelId: string,
): Promise<AssessmentTool> =>
    getLmsSetupByIdSdk({
        client,
        path: { modelId },
    }).then(({ data, config }) =>
        decodeWire(assessmentToolSchema, data, config),
    );

export const createAssessmentTool = (
    body: AssessmentToolCreateRequest,
): Promise<AssessmentTool> =>
    createLmsSetupSdk({
        client,
        body: encodeWire(assessmentToolCreateSchema, body),
    }).then(({ data, config }) =>
        decodeWire(assessmentToolSchema, data, config),
    );

export const editAssessmentTool = (
    body: AssessmentToolEditRequest,
): Promise<AssessmentTool> =>
    editLmsSetupSdk({
        client,
        body: encodeWire(assessmentToolEditSchema, body),
    }).then(({ data, config }) =>
        decodeWire(assessmentToolSchema, data, config),
    );

export const deleteAssessmentTool = (modelId: string): Promise<void> =>
    deleteLmsSetupSdk({ client, path: { modelId } }).then(({ data, config }) =>
        throwOnEntityProcessingErrors(data, config),
    );

export const activateAssessmentTool = (modelId: string): Promise<void> =>
    activateLmsSetupSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const deactivateAssessmentTool = (modelId: string): Promise<void> =>
    deactivateLmsSetupSdk({ client, path: { modelId } }).then(
        ({ data, config }) => throwOnEntityProcessingErrors(data, config),
    );

export const testAssessmentTool = (
    modelId: number,
): Promise<AssessmentToolTestResult> =>
    testLmsSdk({ client, path: { modelId } }).then(({ data, config }) =>
        decodeWire(assessmentToolTestResultSchema, data, config),
    );

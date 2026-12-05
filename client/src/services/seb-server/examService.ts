import {
    archiveExam as archiveExamSdk,
    createExamAdministration as createExamAdministrationSdk,
    deleteExamAdministration as deleteExamAdministrationSdk,
    editExamAdministration as editExamAdministrationSdk,
    editExamConfigurationMapping as editExamConfigurationMappingSdk,
    getExamAdministrationById as getExamAdministrationByIdSdk,
    getExamAdministrations as getExamAdministrationsSdk,
    getExamConfigMappings as getExamConfigMappingsSdk,
    getExamKeysForFollowup as getExamKeysForFollowupSdk,
    screenProctoringActivation as screenProctoringActivationSdk,
    toggleTestRunForExam as toggleTestRunForExamSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type {
    CreateExamAdministrationData,
    GetExamAdministrationsData,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type Exam,
    type ExamCreate,
    type ExamCreateResponse,
    examCreateResponseSchema,
    examCreateSchema,
    type ExamName,
    examNameSchema,
    type ExamPage,
    examPageSchema,
    examSchema,
    type ExamWithURLCreate,
    examWithURLCreateSchema,
} from "@/models/exam.ts";
import {
    type ExamConfigurationMap,
    examConfigurationMapSchema,
} from "@/models/examConfigurationMap.ts";
import {
    AppSignatureKey,
    GrantedAppSignatureKey,
} from "@/models/seb-server/appSignatureKey";
import { Exam as LegacyExam } from "@/models/seb-server/exam";
import { SEBKeys } from "@/models/seb-server/sebKeys";
import * as apiService from "@/services/apiService";
import { throwOnEntityProcessingErrors } from "@/services/errors/entityProcessingReport.ts";
import { decodeWire, encodeWire } from "@/services/errors/wireCodec.ts";

const baseUrl = "/exam" as const;

export const getExams = (
    query?: GetExamAdministrationsData["query"],
): Promise<ExamPage> =>
    getExamAdministrationsSdk({ client, query }).then(({ data }) =>
        decodeWire(examPageSchema, data),
    );

export const getExamById = (examId: number): Promise<Exam> =>
    getExamAdministrationByIdSdk({
        client,
        path: { modelId: String(examId) },
    }).then(({ data }) => decodeWire(examSchema, data));

export const editExam = (exam: Exam): Promise<Exam> =>
    editExamAdministrationSdk({
        client,
        body: encodeWire(examSchema, exam),
    }).then(({ data }) => decodeWire(examSchema, data));

export const deleteExam = (examId: number): Promise<void> =>
    deleteExamAdministrationSdk({
        client,
        path: { modelId: String(examId) },
    }).then(({ data }) => throwOnEntityProcessingErrors(data));

export const archiveExam = (examId: number): Promise<Exam> =>
    archiveExamSdk({ client, path: { modelId: examId } }).then(({ data }) =>
        decodeWire(examSchema, data),
    );

// applies the test run to an up-coming exam, or ends the test run of an exam in test run
export const toggleTestRun = (examId: number): Promise<Exam> =>
    toggleTestRunForExamSdk({ client, path: { modelId: examId } }).then(
        ({ data }) => decodeWire(examSchema, data),
    );

export const activateScreenProctoring = (
    examId: number,
    enableScreenProctoring: boolean,
): Promise<Exam> =>
    screenProctoringActivationSdk({
        client,
        path: { modelId: examId },
        query: { enableScreenProctoring },
    }).then(({ data }) => decodeWire(examSchema, data));

export const getConsecutiveExamNames = (examId: number): Promise<ExamName[]> =>
    getExamKeysForFollowupSdk({ client, path: { modelId: examId } }).then(
        ({ data }) => decodeWire(examNameSchema.array(), data),
    );

export const getExamConfigMapping = (
    examId: number,
): Promise<ExamConfigurationMap> =>
    getExamConfigMappingsSdk({ client, path: { modelId: examId } }).then(
        ({ data }) => decodeWire(examConfigurationMapSchema, data),
    );

export const editExamConfigMapping = (
    mapping: ExamConfigurationMap,
): Promise<ExamConfigurationMap> =>
    editExamConfigurationMappingSdk({
        client,
        body: encodeWire(examConfigurationMapSchema, mapping),
    }).then(({ data }) => decodeWire(examConfigurationMapSchema, data));

// a 206 holds the new exam's id in its first message
const toCreatedExamId = (response: ExamCreateResponse) => {
    if (!Array.isArray(response)) {
        return response.id;
    }
    const examId = Number(response[0]?.details);
    if (!Number.isInteger(examId)) {
        throw new Error(
            "Exam creation returned a partial response with no exam id",
        );
    }
    return examId;
};

const postExamCreate = (body: CreateExamAdministrationData["body"]) =>
    createExamAdministrationSdk({ client, body }).then(({ data }) =>
        toCreatedExamId(decodeWire(examCreateResponseSchema, data)),
    );

export const createExam = (exam: ExamCreate): Promise<number> =>
    postExamCreate(encodeWire(examCreateSchema, exam));

export const createExamWithURL = (exam: ExamWithURLCreate): Promise<number> =>
    postExamCreate(encodeWire(examWithURLCreateSchema, exam));

export const getExamAppSignatureKeys = async (
    id: string,
): Promise<AppSignatureKey[]> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${id}/sebkeyinfo`,
            options: { _authType: "seb" },
        })
    ).data;

export const getGrantedExamAppSignatureKeys = async (
    parentId: string,
): Promise<GrantedAppSignatureKey[]> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${parentId}/grant`,
            options: { _authType: "seb" },
        })
    ).data;

export const grantExamAppSignatureKeys = async (
    tagName: string,
    parentId: string,
    id: string,
): Promise<GrantedAppSignatureKey> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${parentId}/grant/${id}`,
            data: {},
            options: {
                _authType: "seb",
                params: { tag: tagName },
            },
        })
    ).data;

export const removeGrantExamAppSignatureKeys = async (
    parentId: string,
    id: string,
): Promise<AppSignatureKey[]> =>
    (
        await apiService.deleteRequest({
            url: `${baseUrl}/${parentId}/grant/${id}`,
            options: { _authType: "seb" },
        })
    ).data;

export const checkSEBLock = async (id: string): Promise<boolean> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${id}/check-seb-restriction`,
            options: { _authType: "seb" },
        })
    ).data;

export const addSEBLock = async (id: string): Promise<LegacyExam> =>
    (
        await apiService.putRequest({
            url: `${baseUrl}/${id}/seb-restriction`,
            options: { _authType: "seb" },
        })
    ).data;

export const removeSEBLock = async (id: string): Promise<null> =>
    (
        await apiService.deleteRequest({
            url: `${baseUrl}/${id}/seb-restriction`,
            options: { _authType: "seb" },
        })
    ).data;

export const applyScreenProctoringGroups = async (
    id: string,
    groupIds: number[],
): Promise<LegacyExam> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${id}/screen-proctoring/apply-groups`,
            options: {
                _authType: "seb",
                params: { spsSEBGroupsSelection: groupIds.join(",") },
            },
        })
    ).data;

export const getSEBKeys = async (examId: string): Promise<SEBKeys> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${examId}/seb-restriction`,
            options: { _authType: "seb" },
        })
    ).data;

export const updateSEBKeys = async (sebKeys: SEBKeys): Promise<LegacyExam> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${sebKeys.id}/seb-restriction`,
            data: sebKeys,
            options: {
                _authType: "seb",
                headers: {
                    "Content-Type": "application/json",
                },
            },
        })
    ).data;

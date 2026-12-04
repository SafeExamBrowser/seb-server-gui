import { EntityName } from "@/api/seb-server/generated/hey-api";
import { getExamAdministrations as getExamAdministrationsSdk } from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type { GetExamAdministrationsData } from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import { type ExamPage, examPageSchema } from "@/models/exam.ts";
import {
    AppSignatureKey,
    GrantedAppSignatureKey,
} from "@/models/seb-server/appSignatureKey";
import { ConfigurationExamMapping } from "@/models/seb-server/configurationNode";
import {
    CreateExamPar,
    CreateExamWithURLPar,
    Exam,
} from "@/models/seb-server/exam";
import { SEBKeys } from "@/models/seb-server/sebKeys";
import * as apiService from "@/services/apiService";
import { decodeWire } from "@/services/errors/wireCodec.ts";

const baseUrl = "/exam" as const;
const configMappingBaseUrl = "/exam-configuration-map" as const;

export const getExam = async (id: string): Promise<Exam> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${id}`,
            options: { _authType: "seb" },
        })
    ).data;

export const createExam = async (createExamPar: CreateExamPar): Promise<Exam> =>
    (
        await apiService.postRequest({
            url: baseUrl,
            data: createExamPar,
            options: {
                _authType: "seb",
            },
        })
    ).data;

export const createExamWithURL = async (
    createExamPar: CreateExamWithURLPar,
): Promise<Exam> =>
    (
        await apiService.postRequest({
            url: baseUrl,
            data: createExamPar,
            options: {
                _authType: "seb",
            },
        })
    ).data;

export const updateExam = async (exam: Exam): Promise<Exam> =>
    (
        await apiService.putRequest({
            url: baseUrl,
            data: exam,
            options: { _authType: "seb" },
        })
    ).data;

export const deleteExam = async (id: string): Promise<unknown | null> =>
    (
        await apiService.deleteRequest({
            url: `${baseUrl}/${id}`,
            options: { _authType: "seb" },
        })
    ).data;

export const getExams = (
    query?: GetExamAdministrationsData["query"],
): Promise<ExamPage> =>
    getExamAdministrationsSdk({ client, query }).then(({ data }) =>
        decodeWire(examPageSchema, data),
    );

export const archiveExam = async (id: string): Promise<Exam> =>
    (
        await apiService.patchRequest({
            url: `${baseUrl}/${id}/archive`,
            options: { _authType: "seb" },
        })
    ).data;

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

export const addSEBLock = async (id: string): Promise<Exam> =>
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

export const activateScreenProctoring = async (
    id: string,
    enableScreenProctoring: boolean,
): Promise<Exam> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${id}/screen-proctoring/activation`,
            options: { _authType: "seb", params: { enableScreenProctoring } },
        })
    ).data;

export const applyScreenProctoringGroups = async (
    id: string,
    groupIds: number[],
): Promise<Exam> =>
    (
        await apiService.postRequest({
            url: `${baseUrl}/${id}/screen-proctoring/apply-groups`,
            options: {
                _authType: "seb",
                params: { spsSEBGroupsSelection: groupIds.join(",") },
            },
        })
    ).data;

export const getConsecutiveExamSelection = async (
    id: string,
): Promise<EntityName[]> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${id}/followup`,
            options: { _authType: "seb" },
        })
    ).data;

export const getExamConfigMapping = async (
    examId: number,
): Promise<ConfigurationExamMapping> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/seb-settings/${examId}/examConfigMapping`,
            options: { _authType: "seb" },
        })
    ).data;

export const updateExamConfigMapping = async (
    configMapping: ConfigurationExamMapping,
): Promise<Exam> =>
    (
        await apiService.putRequest({
            url: configMappingBaseUrl,
            data: configMapping,
            options: { _authType: "seb" },
        })
    ).data;

export const getSEBKeys = async (examId: string): Promise<SEBKeys> =>
    (
        await apiService.getRequest({
            url: `${baseUrl}/${examId}/seb-restriction`,
            options: { _authType: "seb" },
        })
    ).data;

export const updateSEBKeys = async (sebKeys: SEBKeys): Promise<Exam> =>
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

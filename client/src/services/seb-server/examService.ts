import {
    applySebRestriction as applySebRestrictionSdk,
    archiveExam as archiveExamSdk,
    checkSebRestriction as checkSebRestrictionSdk,
    createExamAdministration as createExamAdministrationSdk,
    deleteExamAdministration as deleteExamAdministrationSdk,
    deleteSebRestriction as deleteSebRestrictionSdk,
    deleteSecurityGrant as deleteSecurityGrantSdk,
    editExamAdministration as editExamAdministrationSdk,
    editExamConfigurationMapping as editExamConfigurationMappingSdk,
    getActiveSebClients as getActiveSebClientsSdk,
    getAppSignatureKeyInfo as getAppSignatureKeyInfoSdk,
    getExamAdministrationById as getExamAdministrationByIdSdk,
    getExamAdministrations as getExamAdministrationsSdk,
    getExamConfigMappings as getExamConfigMappingsSdk,
    getExamKeysForFollowup as getExamKeysForFollowupSdk,
    getSebRestriction as getSebRestrictionSdk,
    getSecurityKeyEntries as getSecurityKeyEntriesSdk,
    grantAppSignatureKey as grantAppSignatureKeySdk,
    saveSebRestrictionData as saveSebRestrictionDataSdk,
    screenProctoringActivation as screenProctoringActivationSdk,
    screenProctoringGroupApply as screenProctoringGroupApplySdk,
    toggleTestRunForExam as toggleTestRunForExamSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import type {
    CreateExamAdministrationData,
    GetExamAdministrationsData,
} from "@/api/seb-server/generated/hey-api/types.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type AppSignatureKey,
    type AppSignatureKeyGrant,
    appSignatureKeyGrantSchema,
    appSignatureKeySchema,
} from "@/models/appSignatureKey.ts";
import {
    activeSebClientCountSchema,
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
import type { EntityRead } from "@/models/invalidValue.ts";
import {
    sebLockAppliedSchema,
    type SebRestriction,
    sebRestrictionSchema,
} from "@/models/sebRestriction.ts";
import { throwOnEntityProcessingErrors } from "@/services/errors/entityProcessingReport.ts";
import {
    decodePage,
    decodeRows,
    decodeWire,
    encodeWire,
    readEntity,
} from "@/services/errors/wireCodec.ts";

export const getExams = (
    query?: GetExamAdministrationsData["query"],
): Promise<ExamPage> =>
    getExamAdministrationsSdk({ client, query }).then(({ data, config }) =>
        decodePage(examPageSchema, data, config),
    );

// the exam as monitoring reads it, with the old decoding until monitoring converts
export const getExamById = (examId: number): Promise<Exam> =>
    getExamAdministrationByIdSdk({
        client,
        path: { modelId: String(examId) },
    }).then(({ data, config }) => decodeWire(examSchema, data, config));

// the exam as its detail page reads it: shown with its invalid values, never sending them back
export const readExamById = (examId: number): Promise<EntityRead<Exam>> =>
    getExamAdministrationByIdSdk({
        client,
        path: { modelId: String(examId) },
    }).then(({ data, config }) => readEntity(examSchema, data, config));

export const editExam = (exam: Exam): Promise<EntityRead<Exam>> =>
    editExamAdministrationSdk({
        client,
        body: encodeWire(examSchema, exam),
    }).then(({ data, config }) => readEntity(examSchema, data, config));

export const deleteExam = (examId: number): Promise<void> =>
    deleteExamAdministrationSdk({
        client,
        path: { modelId: String(examId) },
    }).then(({ data, config }) => throwOnEntityProcessingErrors(data, config));

export const archiveExam = (examId: number): Promise<EntityRead<Exam>> =>
    archiveExamSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) => readEntity(examSchema, data, config),
    );

// applies the test run to an up-coming exam, or ends the test run of an exam in test run
export const toggleTestRun = (examId: number): Promise<EntityRead<Exam>> =>
    toggleTestRunForExamSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) => readEntity(examSchema, data, config),
    );

export const activateScreenProctoring = (
    examId: number,
    enableScreenProctoring: boolean,
): Promise<EntityRead<Exam>> =>
    screenProctoringActivationSdk({
        client,
        path: { modelId: examId },
        query: { enableScreenProctoring },
    }).then(({ data, config }) => readEntity(examSchema, data, config));

// Sets the screen-proctored groups of an exam with screen proctoring on. It answers with the exam,
// which the GUI doesn't read: its hook reloads the exam and its groups.
export const applyScreenProctoringGroups = (
    examId: number,
    clientGroupIds: number[],
): Promise<void> =>
    screenProctoringGroupApplySdk({
        client,
        path: { modelId: examId },
        query: { spsSEBGroupsSelection: clientGroupIds.join(",") },
    }).then(() => undefined);

export const getConsecutiveExamNames = (examId: number): Promise<ExamName[]> =>
    getExamKeysForFollowupSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) => decodeRows(examNameSchema, data, config).rows,
    );

export const getExamConfigMapping = (
    examId: number,
): Promise<ExamConfigurationMap> =>
    getExamConfigMappingsSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) =>
            decodeWire(examConfigurationMapSchema, data, config),
    );

export const editExamConfigMapping = (
    mapping: ExamConfigurationMap,
): Promise<ExamConfigurationMap> =>
    editExamConfigurationMappingSdk({
        client,
        body: encodeWire(examConfigurationMapSchema, mapping),
    }).then(({ data, config }) =>
        decodeWire(examConfigurationMapSchema, data, config),
    );

export const getActiveSebClientCount = (examId: number): Promise<number> =>
    getActiveSebClientsSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) =>
            decodeWire(activeSebClientCountSchema, data, config),
    );

export const isSebLockApplied = (examId: number): Promise<boolean> =>
    checkSebRestrictionSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) => decodeWire(sebLockAppliedSchema, data, config),
    );

// The SEB lock and the SEB keys writes answer with the exam, which the GUI doesn't read: their hooks
// reload what changed.
export const applySebLock = (examId: number): Promise<void> =>
    applySebRestrictionSdk({ client, path: { modelId: examId } }).then(
        () => undefined,
    );

export const releaseSebLock = (examId: number): Promise<void> =>
    deleteSebRestrictionSdk({ client, path: { modelId: examId } }).then(
        () => undefined,
    );

export const getSebRestriction = (examId: number): Promise<SebRestriction> =>
    getSebRestrictionSdk({ client, path: { modelId: examId } }).then(
        ({ data, config }) => decodeWire(sebRestrictionSchema, data, config),
    );

export const saveSebRestriction = (
    examId: number,
    sebRestriction: SebRestriction,
): Promise<void> =>
    saveSebRestrictionDataSdk({
        client,
        path: { modelId: examId },
        body: encodeWire(sebRestrictionSchema, sebRestriction),
    }).then(() => undefined);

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
    createExamAdministrationSdk({ client, body }).then(({ data, config }) =>
        toCreatedExamId(decodeWire(examCreateResponseSchema, data, config)),
    );

export const createExam = (exam: ExamCreate): Promise<number> =>
    postExamCreate(encodeWire(examCreateSchema, exam));

export const createExamWithURL = (exam: ExamWithURLCreate): Promise<number> =>
    postExamCreate(encodeWire(examWithURLCreateSchema, exam));

export const getAppSignatureKeys = (
    examId: number,
): Promise<AppSignatureKey[]> =>
    getAppSignatureKeyInfoSdk({ client, path: { parentModelId: examId } }).then(
        ({ data, config }) =>
            decodeRows(appSignatureKeySchema, data, config).rows,
    );

export const getAppSignatureKeyGrants = (
    examId: number,
): Promise<AppSignatureKeyGrant[]> =>
    getSecurityKeyEntriesSdk({ client, path: { parentModelId: examId } }).then(
        ({ data, config }) =>
            decodeRows(appSignatureKeyGrantSchema, data, config).rows,
    );

// Grants the app signature key the connection sent. The grant writes answer with what they changed,
// which the GUI doesn't read: their hooks reload the keys and the grants.
export const grantAppSignatureKey = (
    examId: number,
    connectionId: number,
    tag: string,
): Promise<void> =>
    grantAppSignatureKeySdk({
        client,
        path: { parentModelId: examId, modelId: connectionId },
        body: { tag },
    }).then(() => undefined);

export const removeAppSignatureKeyGrant = (
    examId: number,
    grantId: number,
): Promise<void> =>
    deleteSecurityGrantSdk({
        client,
        path: { parentModelId: examId, modelId: grantId },
    }).then(() => undefined);

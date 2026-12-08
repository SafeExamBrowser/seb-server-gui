import {
    createClientGroup as createClientGroupSdk,
    deleteClientGroup as deleteClientGroupSdk,
    editClientGroup as editClientGroupSdk,
    getClientGroups as getClientGroupsSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ClientGroup,
    type ClientGroupExisting,
    examClientGroupCreateSchema,
    type ExamClientGroupPage,
    examClientGroupPageSchema,
    examClientGroupSchema,
} from "@/models/clientGroup.ts";
import { throwOnEntityProcessingErrors } from "@/services/errors/entityProcessingReport.ts";
import {
    decodePage,
    decodeWire,
    encodeWire,
} from "@/services/errors/wireCodec.ts";

// asks for the backend's default maximum page size, so that the page holds every group of the exam
export const examClientGroupsListQuery = (examId: number) => ({
    examId,
    page_size: 500,
});

export const getExamClientGroups = (
    examId: number,
): Promise<ExamClientGroupPage> =>
    getClientGroupsSdk({
        client,
        query: examClientGroupsListQuery(examId),
    }).then(({ data, config }) =>
        decodePage(examClientGroupPageSchema, data, config),
    );

export const createExamClientGroup = (
    examId: number,
    group: ClientGroup,
): Promise<ClientGroupExisting> =>
    createClientGroupSdk({
        client,
        body: { ...encodeWire(examClientGroupCreateSchema, group), examId },
    }).then(({ data, config }) =>
        decodeWire(examClientGroupSchema, data, config),
    );

// the backend keeps what the edit leaves out, e.g. the color and the icon, which the GUI doesn't edit
export const editExamClientGroup = (
    examId: number,
    group: ClientGroupExisting,
): Promise<ClientGroupExisting> =>
    editClientGroupSdk({
        client,
        body: { ...encodeWire(examClientGroupSchema, group), examId },
    }).then(({ data, config }) =>
        decodeWire(examClientGroupSchema, data, config),
    );

export const deleteExamClientGroup = (clientGroupId: number): Promise<void> =>
    deleteClientGroupSdk({
        client,
        path: { modelId: String(clientGroupId) },
    }).then(({ data, config }) => throwOnEntityProcessingErrors(data, config));

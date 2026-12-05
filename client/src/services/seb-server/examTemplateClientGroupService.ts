import {
    createExamTemplateClientGroup as createExamTemplateClientGroupSdk,
    deleteExamTemplateClientGroup as deleteExamTemplateClientGroupSdk,
    editExamTemplateClientGroup as editExamTemplateClientGroupSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ClientGroup,
    type ClientGroupExisting,
    clientGroupExistingSchema,
    clientGroupSchema,
    examTemplateClientGroupSchema,
} from "@/models/clientGroup.ts";
import { decodeWire, encodeWire } from "@/services/errors/wireCodec.ts";

export const createExamTemplateClientGroup = (
    examTemplateId: number,
    group: ClientGroup,
): Promise<ClientGroupExisting> =>
    createExamTemplateClientGroupSdk({
        client,
        body: { ...encodeWire(clientGroupSchema, group), examTemplateId },
    }).then(({ data, config }) =>
        decodeWire(examTemplateClientGroupSchema, data, config),
    );

export const editExamTemplateClientGroup = (
    examTemplateId: number,
    group: ClientGroupExisting,
): Promise<ClientGroupExisting> =>
    editExamTemplateClientGroupSdk({
        client,
        body: {
            ...encodeWire(clientGroupExistingSchema, group),
            examTemplateId,
        },
    }).then(({ data, config }) =>
        decodeWire(examTemplateClientGroupSchema, data, config),
    );

export const deleteExamTemplateClientGroup = async (
    examTemplateId: number,
    clientGroupId: number,
): Promise<void> => {
    await deleteExamTemplateClientGroupSdk({
        client,
        path: {
            parentModelId: String(examTemplateId),
            modelId: String(clientGroupId),
        },
    });
};

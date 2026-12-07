import type { APIRequestContext, APIResponse } from "@playwright/test";

import {
    SEB_SERVER_ADMIN_PASSWORD,
    SEB_SERVER_ADMIN_USERNAME,
} from "../../utils/authenticate.ts";

// Sets up (and checks) backend data that a Flyway e2e script can't hold, through the backend's REST
// API. The requests go through the dev server's /api proxy and the gateway, like the app's.

async function ensureOk(response: APIResponse) {
    if (!response.ok()) {
        throw new Error(
            `${response.url()} answered ${response.status()}: ${await response.text()}`,
        );
    }
    return response;
}

async function adminAuthorization(request: APIRequestContext) {
    const response = await ensureOk(
        await request.post("/api/oauth/token", {
            form: {
                grant_type: "password",
                username: SEB_SERVER_ADMIN_USERNAME,
                password: SEB_SERVER_ADMIN_PASSWORD,
            },
        }),
    );
    const { access_token } = await response.json();
    return `Bearer ${access_token}`;
}

// The status of GET /useraccount/me with the given access token: 200 while the token is valid,
// 401 once the backend revoked it.
export async function currentUserStatus(
    request: APIRequestContext,
    accessToken: string,
) {
    const response = await request.get("/api/admin-api/v1/useraccount/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    return response.status();
}

// Activating an assessment tool tests its LMS connection, which needs client credentials, and those
// are stored encrypted, so a seed can't hold an activatable tool. Creates an inactive MOCKUP tool
// with credentials (the mockup accepts any) and resolves with its id.
export async function createMockupAssessmentTool(
    request: APIRequestContext,
    name: string,
) {
    const response = await ensureOk(
        await request.post("/api/admin-api/v1/lms-setup", {
            headers: { Authorization: await adminAuthorization(request) },
            form: {
                name,
                lmsType: "MOCKUP",
                lmsUrl: "http://lms.mockup.com",
                lmsClientname: "e2e-client",
                lmsClientsecret: "e2e-secret",
            },
        }),
    );
    const { id } = await response.json();
    return Number(id);
}

// Certificates are stored in an encrypted keystore, so a seed can't hold one. Imports the PEM
// certificate under the given alias.
export async function importCertificate(
    request: APIRequestContext,
    alias: string,
    pem: Buffer,
) {
    const authorization = await adminAuthorization(request);
    // The backend creates an institution's keystore on the first read; an import before that
    // answers 404.
    await ensureOk(
        await request.get("/api/admin-api/v1/certificate", {
            headers: { Authorization: authorization },
        }),
    );
    await ensureOk(
        await request.post("/api/admin-api/v1/certificate", {
            headers: {
                Authorization: authorization,
                "Content-Type": "application/octet-stream",
                importFile: `${alias}.pem`,
                alias,
            },
            data: pem,
        }),
    );
}

// The screen proctoring settings of an exam template are stored encrypted, so a seed can't set them.
// Enables screen proctoring with the APPLY_SEB_GROUPS strategy, which gives the template's client
// groups their screen proctoring flag.
export async function enableExamTemplateScreenProctoring(
    request: APIRequestContext,
    examTemplateId: number,
    fallbackGroupName: string,
) {
    await ensureOk(
        await request.post(
            `/api/admin-api/v1/exam-template/${examTemplateId}/screen-proctoring`,
            {
                headers: { Authorization: await adminAuthorization(request) },
                data: {
                    enableScreenProctoring: true,
                    spsCollectingStrategy: "APPLY_SEB_GROUPS",
                    spsCollectingGroupName: fallbackGroupName,
                    spsSEBGroupsSelection: "",
                },
            },
        ),
    );
}

// A connection configuration's download holds its client credentials, which are stored encrypted, so
// a seed can't hold a downloadable configuration (V230's download as an empty file). Creates an
// active connection configuration with the given SEB ping interval (ms) and resolves with its id.
export async function createConnectionConfiguration(
    request: APIRequestContext,
    name: string,
    pingInterval = 1000,
) {
    const authorization = await adminAuthorization(request);
    const response = await ensureOk(
        await request.post("/api/admin-api/v1/client_configuration", {
            headers: { Authorization: authorization },
            form: {
                name,
                sebConfigPurpose: "START_EXAM",
                sebServerPingTime: pingInterval,
            },
        }),
    );
    const { id } = await response.json();
    await ensureOk(
        await request.post(
            `/api/admin-api/v1/client_configuration/${id}/active`,
            {
                headers: { Authorization: authorization },
            },
        ),
    );
    return Number(id);
}

// An exam gets its default connection configuration from its exam template when it is created, so a
// seeded exam has none. Sets it through the exam's edit.
export async function setExamDefaultConnectionConfiguration(
    request: APIRequestContext,
    examId: number,
    connectionConfigurationId: number,
) {
    const authorization = await adminAuthorization(request);
    const response = await ensureOk(
        await request.get(`/api/admin-api/v1/exam/${examId}`, {
            headers: { Authorization: authorization },
        }),
    );
    const exam = await response.json();
    await ensureOk(
        await request.put("/api/admin-api/v1/exam", {
            headers: { Authorization: authorization },
            data: {
                ...exam,
                additionalAttributes: {
                    ...exam.additionalAttributes,
                    DEFAULT_CONNECTION_CONFIGURATION: String(
                        connectionConfigurationId,
                    ),
                },
            },
        }),
    );
}

export type LoggedInstruction = {
    type: string;
    connectionTokens: string[];
    // the lock screen message, "{message=...}"
    attributes: string;
};

// Quit (all) and lock register a SEB_QUIT or SEB_FORCE_LOCK_SCREEN instruction for SEB clients,
// which a seeded connection never picks up and confirms, and log the registration in the user
// activity log ("ClientInstruction [id=..., examId=..., connectionToken=<tokens>, type=<type>,
// attributes=<attributes>]"). Resolves with the instructions logged for the exam.
export async function loggedInstructions(
    request: APIRequestContext,
    examId: number,
): Promise<LoggedInstruction[]> {
    const response = await ensureOk(
        await request.get("/api/admin-api/v1/useractivity", {
            headers: { Authorization: await adminAuthorization(request) },
            params: {
                activity_types: "REGISTER_INSTRUCTION",
                entity_types: "EXAM",
                page_size: 500,
            },
        }),
    );
    const { content }: { content: { entityId: string; message: string }[] } =
        await response.json();
    return content
        .filter((entry) => entry.entityId === String(examId))
        .flatMap((entry) => {
            const match =
                /connectionToken=(.*), type=(\w+), attributes=(.*)\]$/.exec(
                    entry.message,
                );
            if (!match) {
                return [];
            }
            const [, tokens, type, attributes] = match;
            return [{ type, connectionTokens: tokens.split(","), attributes }];
        });
}

// the instructions logged for the exam for any of the clients, so that the instructions other specs
// register on the same exam don't count
export async function loggedInstructionsFor(
    request: APIRequestContext,
    examId: number,
    connectionTokens: readonly string[],
) {
    return (await loggedInstructions(request, examId)).filter((instruction) =>
        instruction.connectionTokens.some((token) =>
            connectionTokens.includes(token),
        ),
    );
}

// the connection tokens of every SEB_QUIT instruction logged for the exam
export async function loggedQuitInstructionTokens(
    request: APIRequestContext,
    examId: number,
) {
    return (await loggedInstructions(request, examId))
        .filter((instruction) => instruction.type === "SEB_QUIT")
        .flatMap((instruction) => instruction.connectionTokens);
}

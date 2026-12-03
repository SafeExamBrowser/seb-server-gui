import type { APIRequestContext, APIResponse } from "@playwright/test";

import {
    SEB_SERVER_ADMIN_PASSWORD,
    SEB_SERVER_ADMIN_USERNAME,
} from "../../utils/authenticate.ts";

// Sets up backend data that a Flyway e2e script can't hold, through the backend's REST API.
// The requests go through the dev server's /api proxy and the gateway, like the app's.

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

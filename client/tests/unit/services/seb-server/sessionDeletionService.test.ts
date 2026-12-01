import type { InternalAxiosRequestConfig } from "axios";
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import { heySebServerClient } from "@/api/seb-server/http/heySebServerClient.ts";
import { useAuthStore } from "@/composables/store/useAuthStore";
import {
    deleteSessions,
    getSessionDeletionReport,
} from "@/services/seb-server/sessionDeletionService.ts";

const EMPTY_REPORT = {
    searchName: "jsmith",
    sebServerDeletions: [],
    spsDeletions: [],
};

const SEB_SERVER_SESSION = {
    uuid: "0d3c3f4e-5b6a-4f7e-8a9b-1c2d3e4f5a6b",
    clientName: "jsmith",
    clientIp: "192.168.1.42",
    clientMachineName: "LAB-PC-07",
    clientOsName: "Windows 11 Pro, 10.0.22631 (x64)",
    clientVersion: "3.9.0 (x64)",
    creationTime: 1796029200000,
    terminationTime: 1796036400000,
};

const SPS_SESSION = {
    uuid: "7f1e2d3c-4b5a-4968-8776-655443322110",
    clientName: "jsmith",
    clientIp: "192.168.1.42",
    clientMachineName: "LAB-PC-07",
    clientOsName: "Windows 11 Pro, 10.0.22631 (x64)",
    clientVersion: "3.9.0 (x64)",
    creationTime: 1796029500000,
    terminationTime: 1796036400000,
};

const SPS_DELETION = {
    session: SPS_SESSION,
    groupName: "Room HG E 1",
    examName: "Physics Final HS26",
    examUUID: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    institutionId: 1,
    numberOfScreenshots: 412,
};

// Replaces only the HTTP transport: the generated SDK, zod and the axios
// interceptors behind heySebServerClient all run for real.
function fakeBackendResponding(body: unknown) {
    const requests: InternalAxiosRequestConfig[] = [];
    heySebServerClient.instance.defaults.adapter = (config) => {
        requests.push(config);
        return Promise.resolve({
            data: body,
            status: 200,
            statusText: "OK",
            headers: {},
            config,
        });
    };
    return requests;
}

function describeRequest(config: InternalAxiosRequestConfig) {
    const url = new URL(config.url ?? "", "http://localhost");
    return {
        method: config.method,
        path: url.pathname,
        query: [...url.searchParams],
        authorization: config.headers.Authorization,
    };
}

describe("sessionDeletionService", () => {
    beforeEach(() => {
        // Signs in the way the login flow does, so the real auth interceptor
        // finds a token to attach.
        setActivePinia(createPinia());
        const tokens = {
            access_token: "test-access-token",
            refresh_token: "test-refresh-token",
            expires_in: 3_600_000,
        };
        useAuthStore().updateAuthData({
            sebServer: tokens,
            proctorServer: tokens,
        });
    });

    it("requests the deletion report with the search name", async () => {
        const requests = fakeBackendResponding(EMPTY_REPORT);

        await getSessionDeletionReport("jsmith");

        expect(requests.map(describeRequest)).toEqual([
            {
                method: "get",
                path: "/api/admin-api/v1/session-delete",
                query: [["searchName", "jsmith"]],
                authorization: "Bearer test-access-token",
            },
        ]);
    });

    it("posts the deletion with every excluded session as its own excludes parameter", async () => {
        const requests = fakeBackendResponding(EMPTY_REPORT);

        await deleteSessions("jsmith", ["token-a", "token-b"]);

        // Repeated parameters are what Spring binds to List<String> excludes.
        expect(requests.map(describeRequest)).toEqual([
            {
                method: "post",
                path: "/api/admin-api/v1/session-delete",
                query: [
                    ["searchName", "jsmith"],
                    ["excludes", "token-a"],
                    ["excludes", "token-b"],
                ],
                authorization: "Bearer test-access-token",
            },
        ]);
    });

    it("leaves excludes off the deletion when no session is excluded", async () => {
        const requests = fakeBackendResponding(EMPTY_REPORT);

        await deleteSessions("jsmith", []);

        expect(requests.map(describeRequest)).toEqual([
            {
                method: "post",
                path: "/api/admin-api/v1/session-delete",
                query: [["searchName", "jsmith"]],
                authorization: "Bearer test-access-token",
            },
        ]);
    });

    it("decodes the report into the fields the GUI uses, with times as Dates", async () => {
        fakeBackendResponding({
            searchName: "jsmith",
            sebServerDeletions: [SEB_SERVER_SESSION],
            spsDeletions: [SPS_DELETION],
        });

        const report = await getSessionDeletionReport("jsmith");

        expect(report).toEqual({
            searchName: "jsmith",
            sebServerDeletions: [
                {
                    uuid: "0d3c3f4e-5b6a-4f7e-8a9b-1c2d3e4f5a6b",
                    clientName: "jsmith",
                    creationTime: new Date("2026-11-30T09:00:00.000Z"),
                },
            ],
            spsDeletions: [
                {
                    session: {
                        uuid: "7f1e2d3c-4b5a-4968-8776-655443322110",
                        clientName: "jsmith",
                        creationTime: new Date("2026-11-30T09:05:00.000Z"),
                    },
                    examName: "Physics Final HS26",
                    numberOfScreenshots: 412,
                },
            ],
        });
    });

    it("keeps the error of a session that could not be deleted", async () => {
        const failure =
            "Failed to delete SPS Session: 7f1e2d3c-4b5a-4968-8776-655443322110 cause: 500 INTERNAL_SERVER_ERROR";
        fakeBackendResponding({
            searchName: "jsmith",
            sebServerDeletions: [SEB_SERVER_SESSION],
            spsDeletions: [
                {
                    ...SPS_DELETION,
                    session: { ...SPS_SESSION, error: failure },
                },
            ],
        });

        const report = await deleteSessions("jsmith");

        expect(report.spsDeletions).toMatchObject([
            { session: { error: failure } },
        ]);
    });

    it("rejects a report whose session has no uuid", async () => {
        fakeBackendResponding({
            searchName: "jsmith",
            sebServerDeletions: [{ ...SEB_SERVER_SESSION, uuid: undefined }],
            spsDeletions: [],
        });

        const report = getSessionDeletionReport("jsmith");

        await expect(report).rejects.toThrow("Unexpected API response");
        await expect(report).rejects.toThrow("sebServerDeletions[0].uuid");
    });
});

import {
    deleteSessions as deleteSessionsSdk,
    getDeletionReport as getDeletionReportSdk,
} from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type SessionDeletionReport,
    sessionDeletionReportSchema,
} from "@/models/sessionDeletion.ts";
import { decodeWire } from "@/services/errors/wireCodec.ts";

export const getSessionDeletionReport = (
    searchName: string,
): Promise<SessionDeletionReport> =>
    getDeletionReportSdk({ client, query: { searchName } }).then(({ data }) =>
        decodeWire(sessionDeletionReportSchema, data),
    );

export const deleteSessions = (
    searchName: string,
    excludedSessionUuids?: string[],
): Promise<SessionDeletionReport> =>
    deleteSessionsSdk({
        client,
        query: { searchName, excludes: excludedSessionUuids },
    }).then(({ data }) => decodeWire(sessionDeletionReportSchema, data));

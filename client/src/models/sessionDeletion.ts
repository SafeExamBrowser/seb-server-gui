import { z } from "zod";

import {
    zSessionDeletionInfo,
    zSessionDeletionReport,
    zSessionInfo,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { epochMillisCodec } from "@/models/codecs.ts";

export const sessionInfoSchema = zSessionInfo
    .pick({
        uuid: true,
        clientName: true,
        error: true,
    })
    .extend({
        creationTime: epochMillisCodec,
    });

export type SessionInfo = z.infer<typeof sessionInfoSchema>;

export const spsSessionDeletionSchema = zSessionDeletionInfo
    .pick({
        examName: true,
        numberOfScreenshots: true,
    })
    .extend({
        session: sessionInfoSchema,
    });

export type SPSSessionDeletion = z.infer<typeof spsSessionDeletionSchema>;

export const sessionDeletionReportSchema = zSessionDeletionReport
    .pick({
        searchName: true,
    })
    .extend({
        sebServerDeletions: z.array(sessionInfoSchema),
        spsDeletions: z.array(spsSessionDeletionSchema),
    });

export type SessionDeletionReport = z.infer<typeof sessionDeletionReportSchema>;

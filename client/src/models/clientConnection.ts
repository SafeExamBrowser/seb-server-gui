import { z } from "zod";

import { zClientConnection } from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { requiredInt, tolerantEnum } from "@/models/codecs.ts";

export const CLIENT_CONNECTION_STATUS_VALUES =
    zClientConnection.shape.status.unwrap().options;

// a SEB client connection as stored: a missing ping isn't one of its states
export const clientConnectionSchema = zClientConnection
    .pick({
        connectionToken: true,
        clientAddress: true,
        clientOsName: true,
        clientVersion: true,
    })
    .extend({
        id: requiredInt(
            zClientConnection.shape.id,
            "Client connection is missing its id",
        ),
        status: tolerantEnum(
            zClientConnection.shape.status.unwrap(),
        ).optional(),
    });
export type ClientConnection = z.infer<typeof clientConnectionSchema>;

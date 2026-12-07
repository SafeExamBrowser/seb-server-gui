import { z } from "zod";

import {
    zAppSignatureKeyInfo,
    zSecurityKey,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { requiredInt } from "@/models/codecs.ts";

// the SEB client connections that sent a key, by id, with their user session; the wire keys the ids
// as strings
const connectionIdsCodec = z.codec(
    zAppSignatureKeyInfo.shape.connectionIds,
    z.map(z.int(), z.string()),
    {
        decode: (connectionIds, ctx) => {
            if (connectionIds === undefined) {
                ctx.issues.push({
                    code: "custom",
                    message: "App signature key is missing its connections",
                    input: connectionIds,
                });
                return z.NEVER;
            }
            const connections = new Map<number, string>();
            for (const [id, userSession] of Object.entries(connectionIds)) {
                const connectionId = Number(id);
                if (!Number.isInteger(connectionId)) {
                    ctx.issues.push({
                        code: "custom",
                        message: `App signature key has a connection with the id "${id}"`,
                        input: connectionIds,
                    });
                    return z.NEVER;
                }
                connections.set(connectionId, userSession);
            }
            return connections;
        },
        encode: (connections) =>
            Object.fromEntries(
                [...connections].map(([id, userSession]) => [
                    String(id),
                    userSession,
                ]),
            ),
    },
);

// An app signature key the SEB clients of an exam connected with. A connection that sent none counts
// towards a key without a value.
export const appSignatureKeySchema = zAppSignatureKeyInfo
    .pick({ keyValue: true })
    .extend({ connectionIds: connectionIdsCodec });
export type AppSignatureKey = z.infer<typeof appSignatureKeySchema>;

export const appSignatureKeyGrantSchema = zSecurityKey
    .pick({ keyValue: true, tag: true })
    .extend({
        id: requiredInt(
            zSecurityKey.shape.id,
            "App signature key grant is missing its id",
        ),
    });
export type AppSignatureKeyGrant = z.infer<typeof appSignatureKeyGrantSchema>;

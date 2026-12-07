import { getClientConnectionsByIds as getClientConnectionsByIdsSdk } from "@/api/seb-server/generated/hey-api/sdk.gen.ts";
import { heySebServerClient as client } from "@/api/seb-server/http/heySebServerClient.ts";
import {
    type ClientConnection,
    clientConnectionSchema,
} from "@/models/clientConnection.ts";
import { decodeRows } from "@/services/errors/wireCodec.ts";

const chunkSize = 200;

// Note: if we have more then 200 model ids to send, we chunk up the request into several calls
export const getClientConnections = async (
    ids: number[],
): Promise<ClientConnection[]> => {
    const connections: ClientConnection[] = [];
    for (let i = 0; i < ids.length; i += chunkSize) {
        const chunk = ids.slice(i, i + chunkSize);
        const { data, config } = await getClientConnectionsByIdsSdk({
            client,
            query: { modelIds: chunk.join(",") },
        });
        connections.push(
            ...decodeRows(clientConnectionSchema, data, config).rows,
        );
    }
    return connections;
};

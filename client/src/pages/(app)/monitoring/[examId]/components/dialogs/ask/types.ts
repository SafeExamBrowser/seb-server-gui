import type { AppSignatureKeyGrant } from "@/models/appSignatureKey.ts";
import type { ClientConnection } from "@/models/clientConnection.ts";

export type AskConnectionEntry = {
    id: number;
    name: string;
    conn?: ClientConnection;
};

export type EnrichedAsk = {
    keyValue?: string;
    grant?: AppSignatureKeyGrant;
    entries: AskConnectionEntry[];
    sebVersion: string;
    osName: string;
};

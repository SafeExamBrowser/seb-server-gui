import type { ClientGroupExisting } from "@/models/clientGroup.ts";
import { IndicatorObject } from "@/models/seb-server/monitoringEnums";

export type MonitoringRow = {
    id: number;
    connectionToken: string;
    nameOrSession: string;
    clientGroups: ClientGroupExisting[];
    connectionInfo: string;
    status: string;
    missing: boolean;
    invalidSEBVersion: boolean;
    indicators?: Map<number, IndicatorObject>;
    pendingLockScreen: boolean;
    pendingRaiseHand: boolean;
};

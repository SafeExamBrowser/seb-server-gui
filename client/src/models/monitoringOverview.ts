import { z } from "zod";

import {
    zExamMonitoringOverviewData,
    zIndicatorData,
    zIndicators,
    zMonitoringOverviewClientGroup,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { colorCodec, requiredInt, tolerantEnum } from "@/models/codecs.ts";

export const OVERVIEW_CLIENT_GROUP_TYPE =
    zMonitoringOverviewClientGroup.shape.type.unwrap().enum;
export const OVERVIEW_CLIENT_GROUP_TYPE_VALUES =
    zMonitoringOverviewClientGroup.shape.type.unwrap().options;
export type OverviewClientGroupType =
    (typeof OVERVIEW_CLIENT_GROUP_TYPE_VALUES)[number];

const overviewClientGroupSchema = zMonitoringOverviewClientGroup
    .pick({
        name: true,
        clientAmount: true,
        activeClients: true,
        spsGroupUUID: true,
        typeValue: true,
    })
    .extend({
        id: requiredInt(
            zMonitoringOverviewClientGroup.shape.id,
            "Monitoring overview client group is missing its id",
        ),
        type: tolerantEnum(
            zMonitoringOverviewClientGroup.shape.type.unwrap(),
        ).optional(),
    });
export type OverviewClientGroup = z.infer<typeof overviewClientGroupSchema>;

const overviewIndicatorSchema = zIndicatorData.extend({
    color: colorCodec.optional(),
});

export const monitoringOverviewSchema = zExamMonitoringOverviewData.extend({
    clientGroups: z.array(overviewClientGroupSchema).optional(),
    indicators: zIndicators
        .extend({
            WLAN_STATUS: overviewIndicatorSchema.optional(),
            BATTERY_STATUS: overviewIndicatorSchema.optional(),
        })
        .optional(),
});
export type MonitoringOverview = z.infer<typeof monitoringOverviewSchema>;

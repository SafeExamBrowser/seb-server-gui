import { z } from "zod";

import {
    zClientNotification,
    zExtendedClientEvent,
    zPageExtendedClientEvent,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import {
    epochMillisCodec,
    requiredInt,
    requiredTolerantEnum,
    tolerantEnum,
} from "@/models/codecs.ts";

const notificationTypeWire =
    zClientNotification.shape.notificationType.unwrap();
// the notifications a SEB client raises (UNKNOWN is the backend's type for one it can't name)
const knownNotificationTypeWire = notificationTypeWire.exclude(["UNKNOWN"]);
export const NOTIFICATION_TYPE = knownNotificationTypeWire.enum;
export const NOTIFICATION_TYPE_VALUES = knownNotificationTypeWire.options;
export type NotificationType = (typeof NOTIFICATION_TYPE_VALUES)[number];

// Every notification has a type, the wire marks it optional.
const requiredNotificationType = requiredTolerantEnum(
    notificationTypeWire,
    "Client notification is missing its type",
);

// a notification of a SEB client that waits for a supervisor to confirm it
export const clientNotificationSchema = zClientNotification
    .pick({ text: true })
    .extend({
        id: requiredInt(
            zClientNotification.shape.id,
            "Client notification is missing its id",
        ),
        notificationType: requiredNotificationType,
    });
export type ClientNotification = z.infer<typeof clientNotificationSchema>;

const clientEventTypeWire = zExtendedClientEvent.shape.type.unwrap();
export const CLIENT_EVENT_TYPE_VALUES = clientEventTypeWire.options;

// the log levels the client logs list filters by
const clientLogTypeWire = clientEventTypeWire.extract([
    "INFO_LOG",
    "WARN_LOG",
    "ERROR_LOG",
]);
export const CLIENT_LOG_TYPE = clientLogTypeWire.enum;
export const CLIENT_LOG_TYPE_VALUES = clientLogTypeWire.options;
export type ClientLogType = (typeof CLIENT_LOG_TYPE_VALUES)[number];

// An entry of a SEB client's log. Its value is numericValue: the backend writes `value` as NaN
// (a string in JSON) for an entry without one.
const clientLogSchema = zExtendedClientEvent
    .pick({ text: true, numericValue: true })
    .extend({
        id: requiredInt(
            zExtendedClientEvent.shape.id,
            "Client event is missing its id",
        ),
        type: tolerantEnum(clientEventTypeWire).optional(),
        // the client's time and the time the server received the entry
        timestamp: epochMillisCodec.optional(),
        serverTime: epochMillisCodec.optional(),
    });

export const clientLogPageSchema = zPageExtendedClientEvent
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({ content: z.array(clientLogSchema).optional() });

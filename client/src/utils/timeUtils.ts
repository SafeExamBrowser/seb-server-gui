import { toZonedTime } from "date-fns-tz";

import { DateTime, TimeRange } from "@/components/widgets/formBuilder/types";
import { currentUserQueryOptions } from "@/composables/useCurrentUser";
import { queryClient } from "@/services/http/queryClient";

export function getCurrentDateString(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    return `${year}-${month}-${day}`;
}

export function formatDate(dateString: string): string {
    const [year, month, day] = dateString.split("-");
    return `${day}.${month}.${year}`;
}

// A date-only picker (e.g. `v-date-input`) yields a `Date` at the browser's
// local midnight. Backends that resolve a date filter in a server-side timezone
// (the SEB Server quiz lookup snaps to the user's *profile* timezone) would then
// see an off-by-one day whenever the browser timezone differs from it. Anchoring
// to 12:00 UTC of the picked calendar date keeps the day stable across all
// practical timezones.
export function calendarDateToUtcMillis(date: Date): number {
    return Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        12,
        0,
        0,
        0,
    );
}

export function formatIsoToReadableDateTime(dateStr?: string | null): string {
    if (!dateStr) return "";

    return formatDateToReadableDateTime(new Date(dateStr));
}

export function formatDateToReadableDateTime(date?: Date): string {
    if (!date) {
        return "";
    }

    const datePart = date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    const timePart = date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });

    return `${datePart} • ${timePart}`; // e.g., August 7, 2025 • 11:18
}

export function formatTimestampToFullDate(
    timestamp: number | string | null,
): string {
    if (timestamp === "0" || timestamp == null) return "";

    const tsNum = typeof timestamp === "string" ? Number(timestamp) : timestamp;
    if (!Number.isFinite(tsNum)) return "";

    const date = convertUTCToTimeZone(tsNum);

    const day = ("0" + date.getDate()).slice(-2);
    const month = ("0" + (date.getMonth() + 1)).slice(-2);
    const year = date.getFullYear();

    const hours = ("0" + date.getHours()).slice(-2);
    const minutes = ("0" + date.getMinutes()).slice(-2);
    const seconds = ("0" + date.getSeconds()).slice(-2);

    return `${day}.${month}.${year} ${hours}:${minutes}:${seconds}`;
}

export function formatTimestampToDate(timestamp: number): string {
    if (timestamp === 0) {
        return "";
    }

    const date = convertUTCToTimeZone(timestamp);

    const day = ("0" + date.getDate()).slice(-2);
    const month = ("0" + (date.getMonth() + 1)).slice(-2);
    const year = date.getFullYear();

    return day + "." + month + "." + year;
}

export function formatTimestampToTime(timestamp: number): string {
    if (timestamp === 0) {
        return "";
    }

    const date = convertUTCToTimeZone(timestamp);

    const hours = ("0" + date.getHours()).slice(-2);
    const minutes = ("0" + date.getMinutes()).slice(-2);
    const seconds = ("0" + date.getSeconds()).slice(-2);

    return hours + ":" + minutes + ":" + seconds;
}

export function toTimeString(milliseconds: number): string {
    let totalSeconds: number = Math.floor(milliseconds / 1000);

    const hours: number = Math.floor(totalSeconds / 3600);
    totalSeconds %= 3600;
    const minutes: number = Math.floor(totalSeconds / 60);
    const seconds: number = totalSeconds % 60;

    const hoursString: string = hours.toString().padStart(2, "0");
    const minutesString: string = minutes.toString().padStart(2, "0");
    const secondsString: string = seconds.toString().padStart(2, "0");

    return hoursString + ":" + minutesString + ":" + secondsString;
}

export function toSeconds(milliseconds: number): number {
    return Math.floor(milliseconds / 1000);
}

export function secondsToTimeString(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;
    const minutes = Math.floor(seconds / 60);
    seconds %= 60;

    const hoursStr = String(hours).padStart(2, "0");
    const minutesStr = String(minutes).padStart(2, "0");
    const secondsStr = String(seconds).padStart(2, "0");

    return `${hoursStr}:${minutesStr}:${secondsStr}`;
}

export function formatSqlDateToString(sqlDate: string): string {
    if (sqlDate.length === 0) {
        return "";
    }

    if (!sqlDate.includes("-")) {
        return "";
    }

    const [year, month, day] = sqlDate.split("-");
    return `${day}.${month}.${year}`;
}

export function getStartAndEndTimestampOfDay(sqlDate: string): {
    start: string;
    end: string;
} {
    const startTime = new Date(`${sqlDate}T00:01:00.000Z`).getTime();
    const endTime = new Date(`${sqlDate}T23:59:59.999Z`).getTime();

    return {
        start: startTime.toString(),
        end: endTime.toString(),
    };
}

function convertUTCToTimeZone(utcDate: number): Date {
    const utcDateObject = new Date(utcDate);
    // plain function without a reactive context: read the cached current user once
    const timezone: string | undefined = queryClient.getQueryData(
        currentUserQueryOptions().queryKey,
    )?.timezone;
    if (timezone === null || timezone === undefined) {
        return utcDateObject;
    }

    return toZonedTime(utcDateObject, timezone);
}

export function calcTimePeriod(
    timePeriodSelect: number,
    timePeriodField: number,
): [string, string] {
    return [
        getTimestampFromPeriodSelection(timePeriodSelect, timePeriodField),
        Date.now().toString(),
    ];
}

export function calcTimeSelection(timeSelectionPicker: {
    value: [Date, Date] | null;
}): [string, string] {
    if (timeSelectionPicker.value == null) {
        return ["", ""];
    }
    const [start, end] = timeSelectionPicker.value;
    return [start.getTime().toString(), end.getTime().toString()];
}

export function getTimestampFromPeriodSelection(
    timePeriod: number,
    amount: number,
): string {
    const now = new Date();

    switch (timePeriod) {
        case 1: // days
            now.setDate(now.getDate() - amount);
            break;

        case 2: // weeks
            now.setDate(now.getDate() - 7 * amount);
            break;

        case 3: // months
            now.setMonth(now.getMonth() - amount);
            break;

        case 4: // years
            now.setFullYear(now.getFullYear() - amount);
            break;
    }

    return now.getTime().toString();
}

export const formatIsoToReadableTimeRange = (range: TimeRange) => {
    const from = getDateWithTime(range.fromDate, range.fromTime);
    const to = getDateWithTime(range.toDate, range.toTime);

    return (
        formatIsoToReadableDateTime(String(from)) +
        " - " +
        formatIsoToReadableDateTime(String(to))
    );
};

export const getTimeRangeFromIsoToReadableDates = (
    from: string,
    to: string,
): TimeRange => {
    const fromDate = new Date(from);
    const toDate = new Date(to);

    const timeRange: TimeRange = {
        fromDate: fromDate,
        fromTime: `${fromDate.getHours()}:${fromDate.getMinutes()}`,
        toDate: toDate,
        toTime: `${toDate.getHours()}:${toDate.getMinutes()}`,
    };

    return timeRange;
};

export const getTimestampFromDateAndTime = (
    date: Date,
    time: string,
): number => {
    const timeSplit = time.split(":");
    date.setHours(Number(timeSplit[0]), Number(timeSplit[1]));
    return date.getTime();
};

export const getTimestampFromDateTime = (dateTime: DateTime): number => {
    const date = dateTime.date;
    const time = dateTime.time.split(":");
    date.setHours(Number(time[0]), Number(time[1]));
    return date.getTime();
};

export const getDateWithTime = (date: Date, time: string): Date => {
    const timeSplit = time.split(":");
    date.setHours(Number(timeSplit[0]), Number(timeSplit[1]));
    return new Date(date);
};

export const getDateWithTimeBackendFormat = (
    date: Date,
    time: string,
): string => {
    const dateWithTime = getDateWithTime(date, time);
    const day = ("0" + dateWithTime.getUTCDate()).slice(-2);
    const month = ("0" + (dateWithTime.getUTCMonth() + 1)).slice(-2);
    const year = dateWithTime.getFullYear();

    const hours = ("0" + dateWithTime.getUTCHours()).slice(-2);
    const minutes = ("0" + dateWithTime.getUTCMinutes()).slice(-2);
    const seconds = ("0" + dateWithTime.getUTCSeconds()).slice(-2);

    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.000Z`;
};

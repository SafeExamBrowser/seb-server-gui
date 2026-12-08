import i18n from "@/i18n";
import { isKnownEnumValue } from "@/models/codecs.ts";
import { EXAM_STATUS_VALUES, examStatusColor } from "@/models/exam.ts";
import {
    scheduledDeleteStatusColor,
    ScheduledDeleteStatusEnum,
} from "@/models/scheduledDeletion.ts";

type I18nLike = { t: (key: string, ...args: unknown[]) => string };

export function translate(
    key: string | null | undefined,
    i18nParam?: I18nLike | null,
): string {
    if (key == null || key === "") return "";

    if (i18nParam != null) {
        return i18nParam.t(key);
    }
    return i18n.global.t(key);
}

export function getExamStatusFilterColor(status: unknown): string {
    if (
        typeof status !== "string" ||
        !isKnownEnumValue(EXAM_STATUS_VALUES, status)
    ) {
        return "";
    }
    return examStatusColor[status];
}

export function getScheduledDeleteStatusFilterColor(
    status: ScheduledDeleteStatusEnum | null,
): string {
    if (!status) return "";
    return scheduledDeleteStatusColor[status] ?? "";
}

export function createStringCommaList(values: number[] | string[]): string {
    let stringIdList = "";
    if (values.length === 0) {
        return stringIdList;
    }

    for (let i = 0; i < values.length; i++) {
        stringIdList += values[i] + ",";
    }

    stringIdList = stringIdList.substring(0, stringIdList.length - 1);

    return stringIdList;
}

export function createNumberIdList(ids: string | null | undefined): number[] {
    // checks if string is null or if it includes comma or numbers
    if (ids == null || !/^[0-9,]*$/.test(ids)) {
        return [];
    }

    return ids.split(",").map((id) => parseInt(id));
}

export function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function formatPing(milliseconds: number | null): string {
    if (milliseconds === null || milliseconds === undefined) return "-";

    if (milliseconds < 1000) {
        return `${milliseconds}ms ago`;
    }

    const seconds = Math.floor(milliseconds / 1000);

    if (seconds < 60) {
        return `${seconds}s ago`;
    } else if (seconds < 3600) {
        const mins = Math.floor(seconds / 60);
        return `${mins}m ago`;
    } else {
        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
    }
}

export const isURL = (val: string): boolean => {
    const regexURL =
        /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)/gm;
    return regexURL.test(val);
};

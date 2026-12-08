import type {
    LocationQuery,
    LocationQueryRaw,
    LocationQueryValueRaw,
} from "vue-router";

import type { Exam } from "@/models/exam.ts";
import { CLIENT_STATE } from "@/models/monitoringConnection.ts";
import { useMonitoringStore } from "@/pages/(app)/monitoring/[examId]/composables/store/useMonitoringStore.ts";
import { MonitoringHeaderEnum } from "@/pages/(app)/monitoring/[examId]/types.ts";
import router from "@/router/router.ts";

function addQueryParam(query: LocationQueryRaw) {
    void router.push({
        query,
    });
}

export function goToMonitoring(
    header: MonitoringHeaderEnum,
    value: string | boolean,
    examId: string,
) {
    const query: LocationQueryRaw = {
        [String(header)]: value as LocationQueryValueRaw,
    };

    void router.push({
        name: "/(app)/monitoring/[examId]/client/",
        params: { examId },
        query,
    });
}

export function goToMonitoringOfGroup(value: string | boolean, exam: Exam) {
    const query: LocationQueryRaw = {
        [MonitoringHeaderEnum.SHOW_CLIENT_GROUPS]:
            value as LocationQueryValueRaw,
        [MonitoringHeaderEnum.SHOW_STATES]: getScreenProctoringState(
            exam,
        ) as LocationQueryValueRaw,
    };

    void router.push({
        name: "/(app)/monitoring/[examId]/client/",
        params: { examId: String(exam.id) },
        query,
    });
}

function getScreenProctoringState(exam: Exam): string {
    if (!exam.lmsSetupId) {
        return `${CLIENT_STATE.READY},${CLIENT_STATE.ACTIVE},${CLIENT_STATE.MISSING}`;
    }

    return `${CLIENT_STATE.ACTIVE},${CLIENT_STATE.MISSING}`;
}

export function goToMonitoringDetails(
    examId: string,
    connectionToken: string,
    query: LocationQueryRaw,
) {
    useMonitoringStore().currentMonitoringQuery = query;

    void router.push({
        name: "/(app)/monitoring/[examId]/client/[connectionToken]/",
        params: { examId, connectionToken },
    });
}

export function applyFilter(
    query: LocationQuery,
    filterType: MonitoringHeaderEnum,
    filterValue: string,
) {
    removeAllSelectedClients();

    const workingQuery = Object.fromEntries(
        Object.entries(query as Record<string, unknown>).filter(
            ([k]) => k !== MonitoringHeaderEnum.SHOW_ALL,
        ),
    ) as LocationQuery;

    if (
        typeof workingQuery[filterType] === "string" &&
        workingQuery[filterType].includes(filterValue)
    ) {
        removeQueryParam(workingQuery, filterType, filterValue);
        return;
    }

    if (typeof workingQuery[filterType] === "string") {
        filterValue = `${workingQuery[filterType]},${filterValue}`;
    }

    addQueryParam({
        ...workingQuery,
        [filterType]: filterValue,
    });
}

export function applyShowAllFilter() {
    removeAllSelectedClients();

    addQueryParam({
        [String(MonitoringHeaderEnum.SHOW_ALL)]: "true",
    });
}

function removeAllSelectedClients() {
    if (useMonitoringStore().selectedMonitoringIds.length > 0) {
        useMonitoringStore().selectedMonitoringIds = [];
    }
}

function removeQueryParam(
    query: LocationQuery,
    filterType: MonitoringHeaderEnum,
    filterValue: string,
) {
    const record: Record<string, string> = {};

    Object.entries(query).forEach(([k, v]) => {
        if (typeof v === "string") {
            record[k] = v;
        }
    });

    if (!(filterType in record)) {
        addQueryParam({ ...record });
        return;
    }

    const currentValue = record[filterType];
    const values = currentValue.split(",");
    const filteredValues = values.filter(
        (value) => value.trim() !== filterValue,
    );

    if (filteredValues.length === 0) {
        const rest = Object.fromEntries(
            Object.entries(record).filter(([k]) => k !== filterType),
        );
        addQueryParam({ ...rest });
        return;
    }

    addQueryParam({
        ...record,
        [filterType]: filteredValues.join(","),
    });
}

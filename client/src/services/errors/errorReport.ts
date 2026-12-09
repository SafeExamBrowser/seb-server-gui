import type { EntityRead } from "@/models/invalidValue.ts";
import type { SkippedRow } from "@/models/types.ts";
import { ERROR_CODE_NAMES } from "@/services/errors/backendErrorText.ts";
import type { APIMessage, AppError } from "@/services/errors/types.ts";

function describeMessage(message: APIMessage): string {
    const code = [message.messageCode, ERROR_CODE_NAMES[message.messageCode]]
        .filter(Boolean)
        .join(" ");
    const parts = [
        code,
        message.systemMessage,
        message.details ? `details: ${message.details}` : undefined,
        message.attributes?.length
            ? `attributes: ${JSON.stringify(message.attributes)}`
            : undefined,
    ].filter(Boolean);
    return `  - ${parts.join(" | ")}`;
}

function statusOf(error: AppError): number | undefined {
    return "status" in error ? error.status : undefined;
}

export function formatErrorReport(
    error: AppError,
    now: Date = new Date(),
): string {
    const request = [error.method, error.url].filter(Boolean).join(" ");
    const lines = [
        "SEB Server GUI error report",
        `Time:    ${now.toISOString()}`,
        `Request: ${request || "unknown"}`,
        `Status:  ${statusOf(error) ?? "none"}`,
        `Kind:    ${error.kind}`,
    ];
    if (error.kind === "backend") {
        lines.push("Messages:", ...error.messages.map(describeMessage));
    } else if (error.kind === "rate-limit") {
        lines.push(`Code:    ${error.code ?? "none"}`);
    } else if (error.kind === "unreadable") {
        lines.push(
            `Entity:  ${error.entityId ?? "unknown"}`,
            "Unreadable data:",
            ...error.issues.map(
                (issue) =>
                    `  - ${issue.path || "(response)"}: ${issue.message}`,
            ),
        );
    } else {
        lines.push(`Message: ${error.message}`);
    }
    return lines.join("\n");
}

// the rows of a list the GUI skipped because it couldn't read them
export function formatSkippedRowsReport(
    skippedRows: SkippedRow[],
    now: Date = new Date(),
) {
    const lines = [
        "SEB Server GUI report: entries the GUI couldn't read",
        `Time:    ${now.toISOString()}`,
        "Entries:",
    ];
    for (const row of skippedRows) {
        lines.push(`  - row ${row.index}, entry ${row.entityId ?? "unknown"}`);
        lines.push(
            ...row.issues.map(
                (issue) => `      ${issue.path || "(row)"}: ${issue.message}`,
            ),
        );
    }
    return lines.join("\n");
}

// the invalid values of an entity the GUI read (services/errors/wireCodec.ts readEntity)
export function formatInvalidValuesReport(
    read: EntityRead<unknown>,
    now: Date = new Date(),
) {
    const request = [read.request?.method?.toUpperCase(), read.request?.url]
        .filter(Boolean)
        .join(" ");
    return [
        "SEB Server GUI report: invalid values",
        `Time:    ${now.toISOString()}`,
        `Request: ${request || "unknown"}`,
        `Entity:  ${read.entityId ?? "unknown"}`,
        "Invalid values:",
        ...read.issues.map(
            (issue) => `  - ${issue.path || "(entity)"}: ${issue.message}`,
        ),
    ].join("\n");
}

import type { UnexpectedEntry } from "@/models/types.ts";
import { ERROR_CODE_NAMES } from "@/services/errors/backendErrorText.ts";
import type { APIMessage, AppError } from "@/services/errors/types.ts";
import type { WireRequest } from "@/services/errors/wireErrors.ts";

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
    ];
    // data that doesn't match the model is never sent, so there's no request or status
    if (error.kind !== "unsavable") {
        lines.push(
            `Request: ${request || "unknown"}`,
            `Status:  ${statusOf(error) ?? "none"}`,
        );
    }
    lines.push(`Kind:    ${error.kind}`);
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
    } else if (error.kind === "unsavable") {
        lines.push(
            "Data that doesn't match the model, so nothing was sent:",
            ...error.issues.map(
                (issue) => `  - ${issue.path || "(entry)"}: ${issue.message}`,
            ),
        );
    } else {
        lines.push(`Message: ${error.message}`);
    }
    return lines.join("\n");
}

// the entries of a response whose data doesn't match the model (services/errors/wireCodec.ts)
export function formatUnexpectedFormatReport(
    entries: UnexpectedEntry[],
    request?: WireRequest,
    now: Date = new Date(),
) {
    const requestLine = [request?.method?.toUpperCase(), request?.url]
        .filter(Boolean)
        .join(" ");
    const lines = [
        "SEB Server GUI report: data in an unexpected format",
        `Time:    ${now.toISOString()}`,
        `Request: ${requestLine || "unknown"}`,
        "Entries:",
    ];
    for (const entry of entries) {
        const row = entry.index === undefined ? "" : `row ${entry.index + 1}, `;
        const skipped = entry.skipped ? " (not shown)" : "";
        lines.push(`  - ${row}entry ${entry.entityId ?? "unknown"}${skipped}`);
        lines.push(
            ...entry.issues.map(
                (issue) => `      ${issue.path || "(entry)"}: ${issue.message}`,
            ),
        );
    }
    return lines.join("\n");
}

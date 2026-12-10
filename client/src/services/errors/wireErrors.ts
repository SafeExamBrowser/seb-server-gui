import type { WireIssue } from "@/models/types.ts";

// what a service knows about the request whose response it decodes (the axios config)
export type WireRequest = { method?: string; url?: string };

// the field of the model an issue is about, e.g. "additionalAttributes" for
// "additionalAttributes.quiz_start_url"
export const topLevelField = (path: string) => path.split(/[.[]/)[0];

// the fields the issues are about, or their messages where an issue names no field
export const fieldsOf = (issues: WireIssue[]) =>
    [
        ...new Set(
            issues.map((issue) => topLevelField(issue.path) || issue.message),
        ),
    ].join(", ");

const describeIssue = (issue: WireIssue) =>
    issue.path ? `${issue.path}: ${issue.message}` : issue.message;

// The server sent something that isn't the data the GUI asked for at all, e.g. HTML or a list
// where an entity was expected. toAppError turns it into the "unreadable" AppError.
export class UnreadableResponseError extends Error {
    readonly issues: WireIssue[];
    readonly entityId?: string;
    readonly request?: WireRequest;

    constructor(
        issues: WireIssue[],
        context: { entityId?: string; request?: WireRequest },
    ) {
        super(
            `Unexpected API response: ${issues.map(describeIssue).join("; ")}`,
        );
        this.name = "UnreadableResponseError";
        this.issues = issues;
        this.entityId = context.entityId;
        this.request = context.request;
    }
}

// A save would send data that doesn't match the model, e.g. a field the server sent in an
// unexpected format that no form corrects. toAppError turns it into the "unsavable" AppError.
export class UnsavableDataError extends Error {
    readonly issues: WireIssue[];

    constructor(issues: WireIssue[], cause?: unknown) {
        super(
            `Could not serialize API request: ${issues.map(describeIssue).join("; ")}`,
            { cause },
        );
        this.name = "UnsavableDataError";
        this.issues = issues;
    }
}

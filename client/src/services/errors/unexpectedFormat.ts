import i18n from "@/i18n";
import type { UnexpectedEntry } from "@/models/types.ts";
import { formatUnexpectedFormatReport } from "@/services/errors/errorReport.ts";
import { fieldsOf, type WireRequest } from "@/services/errors/wireErrors.ts";
import { warnWire } from "@/services/errors/wireWarnings.ts";
import { copyErrorReport, notify } from "@/services/notifications/notify.ts";

const NAMED_ENTRIES = 3;
const NAME_LENGTH = 40;

const shorten = (name: string) =>
    name.length > NAME_LENGTH ? `${name.slice(0, NAME_LENGTH)}…` : name;

function labelOf(entry: UnexpectedEntry) {
    const name = entry.name ? `"${shorten(entry.name)}"` : undefined;
    if (name && entry.entityId) {
        return `${name} (${entry.entityId})`;
    }
    if (name ?? entry.entityId) {
        return name ?? entry.entityId;
    }
    if (entry.index !== undefined) {
        return i18n.global.t("errors.backend.unexpectedFormat.row", {
            row: entry.index + 1,
        });
    }
    return undefined;
}

function describeEntries(entries: UnexpectedEntry[]) {
    if (entries.length === 1) {
        const [entry] = entries;
        const fields = fieldsOf(entry.issues);
        const label = labelOf(entry);
        return label
            ? i18n.global.t("errors.backend.unexpectedFormat.entry", {
                  entry: label,
                  fields,
              })
            : i18n.global.t("errors.backend.unexpectedFormat.response", {
                  fields,
              });
    }
    const named = entries
        .slice(0, NAMED_ENTRIES)
        .map((entry) => labelOf(entry))
        .filter(Boolean)
        .join(", ");
    const more = entries.length - NAMED_ENTRIES;
    return i18n.global.t("errors.backend.unexpectedFormat.entries", {
        count: entries.length,
        entries:
            more > 0
                ? `${named} ${i18n.global.t("errors.backend.unexpectedFormat.more", { count: more })}`
                : named,
    });
}

// Tells the user which entries of a response don't match the model, once per session, so a page
// that refetches or polls doesn't repeat it. Copy details has every field and issue.
export function reportUnexpectedFormat(
    entries: UnexpectedEntry[],
    request?: WireRequest,
) {
    if (entries.length === 0) {
        return;
    }
    warnWire("read data that doesn't match the model", { request, entries });
    const report = formatUnexpectedFormatReport(entries, request);
    notify.warning(
        i18n.global.t("errors.backend.unexpectedFormat.title"),
        describeEntries(entries),
        {
            dedupeKey: `unexpected-format:${request?.method} ${request?.url}:${JSON.stringify(entries)}`,
            oncePerSession: true,
            actionLabel: i18n.global.t("errors.backend.unexpected.copyAction"),
            onAction: () => {
                void copyErrorReport(report);
            },
        },
    );
}

import i18n from "@/i18n";
import {
    entityIssuesOf,
    type EntityRead,
    invalidFieldsOf,
    type InvalidValue,
    type InvalidValueReason,
    isInvalidValue,
} from "@/models/invalidValue.ts";

const rawText = (raw: unknown) =>
    typeof raw === "string" ? raw : JSON.stringify(raw);

// how a read view shows an invalid value: as it came in
export const invalidValueText = (value: InvalidValue) => {
    switch (value.reason) {
        case "missing":
            return i18n.global.t("invalidValues.missing");
        case "unknown":
            return i18n.global.t("general.unknownValue", {
                value: rawText(value.raw),
            });
        default:
            return rawText(value.raw);
    }
};

// a text field of a read entity, as a read view shows it
export const readableText = (value?: string | InvalidValue) =>
    isInvalidValue(value) ? invalidValueText(value) : (value ?? "");

export const INVALID_VALUE_PROBLEM_I18N_KEYS: Record<
    InvalidValueReason,
    string
> = {
    unknown: "invalidValues.marker.unknown",
    wrongType: "invalidValues.marker.wrongType",
    missing: "invalidValues.marker.missing",
    saveRule: "invalidValues.marker.saveRule",
};

// How a page deals with the invalid values of its entity. Defined next to the page.
export type InvalidValuesArea = {
    // the box or form that fixes a field, by the full i18n key of its title; a field without an
    // entry can't be fixed in the GUI
    fixIn: Readonly<Partial<Record<string, string>>>;
    // a field's screen label, as a full i18n key; a field without one is named by its wire name
    labels: Readonly<Partial<Record<string, string>>>;
    // the fields a box's save sends, by the same key as fixIn; a box without an entry sends the whole
    // entity
    sends?: Readonly<Partial<Record<string, readonly string[]>>>;
};

const labelOf = (labels: InvalidValuesArea["labels"], field: string) => {
    const key = labels[field];
    return key ? i18n.global.t(key) : field;
};

// the name of the entity as a whole, if it has an issue of its own
const wholeEntryNames = <T>(read: EntityRead<T>) =>
    entityIssuesOf(read).length > 0
        ? [i18n.global.t("invalidValues.wholeEntry")]
        : [];

// the invalid values of an entity by their screen labels, for the user
export const invalidValueNames = <T>(
    read: EntityRead<T>,
    labels: InvalidValuesArea["labels"],
) => [
    ...invalidFieldsOf(read.entity).map((field) => labelOf(labels, field)),
    ...wholeEntryNames(read),
];

// the invalid fields a box's save would send that its own form doesn't fix
const blockersOf = (
    invalidFields: string[],
    area: InvalidValuesArea,
    box: string,
) => {
    const sent = area.sends?.[box];
    return invalidFields.filter(
        (field) => area.fixIn[field] !== box && (!sent || sent.includes(field)),
    );
};

// A box stays closed while its save would send an invalid value its own form doesn't fix, with a
// tooltip that says where to fix it, or that nobody can here. A value counts as fixable in another
// box only if that box can open itself: two boxes that each send the other's invalid value can fix
// neither, as long as each box saves the whole entity. A box opens while its entity is loading.
export function editGate<T>(
    area: InvalidValuesArea,
    box: string,
    read?: EntityRead<T>,
) {
    if (!read) {
        return { disabled: false };
    }

    const invalidFields = invalidFieldsOf(read.entity);
    const wholeEntryInvalid = entityIssuesOf(read).length > 0;
    const blockers = blockersOf(invalidFields, area, box);
    if (blockers.length === 0 && !wholeEntryInvalid) {
        return { disabled: false };
    }

    const fixableIn = (field: string) => {
        const target = area.fixIn[field];
        return target &&
            !wholeEntryInvalid &&
            blockersOf(invalidFields, area, target).length === 0
            ? target
            : undefined;
    };
    const unfixable = [
        ...blockers
            .filter((field) => !fixableIn(field))
            .map((field) => labelOf(area.labels, field)),
        ...wholeEntryNames(read),
    ];
    const elsewhere = Map.groupBy(
        blockers.filter((field) => fixableIn(field)),
        (field) => fixableIn(field) ?? "",
    );

    const lines = [];
    if (unfixable.length > 0) {
        lines.push(
            i18n.global.t(
                "invalidValues.tooltips.contactAdministrator",
                { fields: unfixable.join(", ") },
                unfixable.length,
            ),
        );
    }
    for (const [target, fields] of elsewhere) {
        lines.push(
            i18n.global.t(
                "invalidValues.tooltips.fixElsewhere",
                {
                    fields: fields
                        .map((field) => labelOf(area.labels, field))
                        .join(", "),
                    box: i18n.global.t(target),
                },
                fields.length,
            ),
        );
    }
    return { disabled: true, tooltip: lines.join(" ") };
}

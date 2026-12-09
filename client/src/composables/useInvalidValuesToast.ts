import { type MaybeRefOrGetter, type Ref, toValue, watch } from "vue";

import i18n from "@/i18n";
import type { EntityRead } from "@/models/invalidValue.ts";
import { formatInvalidValuesReport } from "@/services/errors/errorReport.ts";
import { copyErrorReport, notify } from "@/services/notifications/notify.ts";
import {
    invalidValueNames,
    type InvalidValuesArea,
} from "@/utils/invalidValues.ts";

const TOAST_TIMEOUT_MS = 20_000;

// A detail page announces the invalid values of its entity once per visit: as long as the page
// lives, refetches and save responses don't repeat it.
export const useInvalidValuesToast = <T>(options: {
    read: Readonly<Ref<EntityRead<T> | undefined>>;
    labels: MaybeRefOrGetter<InvalidValuesArea["labels"]>;
    // names the entity in the dedupe key, e.g. "exam"
    entity: string;
    entityLabel: string;
    nameOf: (read: EntityRead<T>) => string;
}) => {
    const announced = new Set<string>();

    watch(
        options.read,
        (read) => {
            if (!read || read.issues.length === 0) {
                return;
            }
            const dedupeKey = `invalid-values:${options.entity}:${read.entityId ?? ""}`;
            if (announced.has(dedupeKey)) {
                return;
            }
            announced.add(dedupeKey);

            const report = formatInvalidValuesReport(read);
            notify.warning(
                i18n.global.t("invalidValues.toast.title"),
                i18n.global.t("invalidValues.toast.text", {
                    entity: options.entityLabel,
                    name: options.nameOf(read),
                    fields: invalidValueNames(
                        read,
                        toValue(options.labels),
                    ).join(", "),
                }),
                {
                    dedupeKey,
                    timeout: TOAST_TIMEOUT_MS,
                    actionLabel: i18n.global.t(
                        "errors.backend.unexpected.copyAction",
                    ),
                    onAction: () => {
                        void copyErrorReport(report);
                    },
                },
            );
        },
        { immediate: true },
    );
};

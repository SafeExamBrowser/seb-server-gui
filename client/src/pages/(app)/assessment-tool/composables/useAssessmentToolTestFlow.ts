import { type Ref } from "vue";

import type { TableItem } from "@/components/widgets/entity-table/types.ts";
import i18n from "@/i18n";
import {
    type AssessmentToolTestResult,
    LMS_SETUP_ERROR_TYPES,
} from "@/models/assessmentTool.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import type { AppError } from "@/services/errors/types.ts";
import { notify } from "@/services/notifications/notify.ts";

// Static per-errorType message keys: the directive forbids programmatically assembled i18n
// keys, and errorType is optional on the wire, so an unmapped/absent value must fall back to
// the backend-provided message instead of rendering a raw missing key.
const TEST_ERROR_MESSAGE_KEYS = {
    API_NOT_SUPPORTED:
        "assessmentToolConnections.test.error.message.API_NOT_SUPPORTED",
    API_ACCESS_DENIED:
        "assessmentToolConnections.test.error.message.API_ACCESS_DENIED",
    MISSING_ATTRIBUTE:
        "assessmentToolConnections.test.error.message.MISSING_ATTRIBUTE",
    TOKEN_REQUEST: "assessmentToolConnections.test.error.message.TOKEN_REQUEST",
    QUIZ_ACCESS_API_REQUEST:
        "assessmentToolConnections.test.error.message.QUIZ_ACCESS_API_REQUEST",
    QUIZ_RESTRICTION_API_REQUEST:
        "assessmentToolConnections.test.error.message.QUIZ_RESTRICTION_API_REQUEST",
    TEMPLATE_CREATION:
        "assessmentToolConnections.test.error.message.TEMPLATE_CREATION",
    APPLY_FULL_INTEGRATION:
        "assessmentToolConnections.test.error.message.APPLY_FULL_INTEGRATION",
} as const;

type TestError = NonNullable<AssessmentToolTestResult["errors"]>[number];

export const useAssessmentToolTestFlow = (config: {
    run: (item: TableItem) => Promise<AssessmentToolTestResult>;
    error: Ref<AppError | undefined>;
    contextLabel: string;
}) => {
    const errorBody = (err: TestError): string => {
        const key =
            err.errorType !== undefined &&
            isKnownEnumValue(LMS_SETUP_ERROR_TYPES, err.errorType)
                ? TEST_ERROR_MESSAGE_KEYS[err.errorType]
                : undefined;
        if (key) {
            return i18n.global.t(key);
        }
        // Unknown/absent errorType: surface the backend message rather than a raw key.
        return (
            err.errorMessage ||
            i18n.global.t("assessmentToolConnections.test.error.title")
        );
    };

    const testAssessmentTool = async (item: TableItem) => {
        try {
            const result = await config.run(item);

            if (result.errors && result.errors.length > 0) {
                result.errors.forEach((err) =>
                    notify.assessmentToolError(
                        {
                            contextLabel: config.contextLabel,
                        },
                        i18n.global.t(
                            "assessmentToolConnections.test.error.title",
                        ),
                        errorBody(err),
                        err.errorMessage,
                    ),
                );
                return;
            }

            notify.success(
                i18n.global.t("assessmentToolConnections.test.success.title"),
                i18n.global.t("assessmentToolConnections.test.success.message"),
            );
        } catch {
            notify.serverError(config.error.value, {
                contextLabel: config.contextLabel,
            });
        }
    };

    return {
        testAssessmentTool,
    };
};

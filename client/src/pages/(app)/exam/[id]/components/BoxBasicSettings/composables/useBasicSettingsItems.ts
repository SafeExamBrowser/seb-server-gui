import { computed, Ref } from "vue";

import {
    KeyValueItem,
    KeyValueItemValue,
} from "@/components/widgets/keyValueList/types.ts";
import i18n from "@/i18n";
import { EXAM_TYPE_VALUES } from "@/models/exam.ts";
import { type InvalidValue, isInvalidValue } from "@/models/invalidValue.ts";
import type { BasicSettings } from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/types.ts";
import { useConsecutiveExamNamesQuery } from "@/pages/(app)/exam/api/useConsecutiveExamNamesQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as timeUtils from "@/utils/timeUtils.ts";

// a value the box shows, or its invalid value with the marker
const shown = <T>(
    value: T | InvalidValue,
    show: (valid: T) => KeyValueItemValue,
): KeyValueItemValue =>
    isInvalidValue(value) ? { type: "invalid", value } : show(value);

export const useBasicSettingsItems = (
    examId: number,
    basicSettings: Ref<BasicSettings>,
    examWithURL: Ref<boolean>,
) => {
    const {
        data: consecutiveExamNames,
        isLoading: loading,
        error: consecutiveExamNamesQueryError,
    } = useConsecutiveExamNamesQuery(examId);

    const errors = computed(() =>
        [toAppErrorOrUndefined(consecutiveExamNamesQueryError.value)].filter(
            (error) => error !== undefined,
        ),
    );

    const consecutiveExamName = (followupId?: number) => {
        if (!consecutiveExamNames.value) {
            return "";
        }
        if (!followupId) {
            return "";
        }

        return (
            consecutiveExamNames.value.find(
                (entity) => entity.modelId === String(followupId),
            )?.name ?? ""
        );
    };

    const items = computed<KeyValueItem[]>(() => {
        const result: KeyValueItem[] = [
            {
                key: "name",
                type: "basic",
                label: i18n.global.t("examDetail.info.name"),
                value: shown(basicSettings.value.quizName, (quizName) => ({
                    type: "string",
                    value: quizName ?? "",
                })),
            },
        ];

        if (examWithURL.value) {
            result.push({
                key: "description",
                type: "basic",
                label: i18n.global.t("examDetail.info.description"),
                value: shown(
                    basicSettings.value.quiz_description,
                    (description) => ({
                        type: "string",
                        value: description ?? "",
                    }),
                ),
            });
        }

        result.push({
            key: "startURL",
            type: "basic",
            label: i18n.global.t("examDetail.info.url"),
            value: shown(basicSettings.value.quiz_start_url, (url) => ({
                type: "link",
                value: url ?? "",
            })),
        });

        result.push({
            key: "quizStartTime",
            type: "basic",
            label: i18n.global.t("examDetail.info.start"),
            value: shown(basicSettings.value.quizStartTime, (start) => ({
                type: "string",
                value: timeUtils.formatDateToReadableDateTime(start),
            })),
        });

        result.push({
            key: "quizEndTime",
            type: "basic",
            label: i18n.global.t("examDetail.info.end"),
            value: shown(basicSettings.value.quizEndTime, (end) => ({
                type: "string",
                value: timeUtils.formatDateToReadableDateTime(end),
            })),
        });

        result.push({
            key: "examType",
            type: "basic",
            label: i18n.global.t("examDetail.info.type"),
            value: shown(basicSettings.value.type, (type) => ({
                type: "string",
                value: enumValueLabel(EXAM_TYPE_VALUES, type, (known) =>
                    i18n.global.t(known),
                ),
            })),
        });

        result.push({
            key: "consecutiveExam",
            type: "basic",
            label: i18n.global.t("examDetail.info.consecutiveExam"),
            value: shown(basicSettings.value.followupId, (followupId) => ({
                type: "string",
                value: consecutiveExamName(followupId),
            })),
        });

        result.push({
            key: "quitPassword",
            type: "basic",
            label: i18n.global.t("examDetail.info.quitPassword"),
            value: shown(basicSettings.value.quitPassword, (password) => ({
                type: "password",
                value: password ?? "",
            })),
        });

        result.push({
            key: "encryptPassword",
            type: "basic",
            label: i18n.global.t("examDetail.info.encryptPassword"),
            value: {
                type: "password",
                value: basicSettings.value.encryptPassword ?? "",
            },
        });

        result.push({
            key: "screenProctoringEnabled",
            type: "basic",
            label: i18n.global.t("screenProctoring.enabled.label"),
            value: shown(
                basicSettings.value.screenProctoringEnabled,
                (enabled) => ({ type: "boolean", value: enabled }),
            ),
        });

        return result;
    });

    return {
        items,
        consecutiveExamNames,
        loading,
        errors,
    };
};

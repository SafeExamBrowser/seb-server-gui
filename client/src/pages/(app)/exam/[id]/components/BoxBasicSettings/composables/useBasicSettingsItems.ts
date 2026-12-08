import { computed, Ref } from "vue";

import { KeyValueItem } from "@/components/widgets/keyValueList/types.ts";
import i18n from "@/i18n";
import { EXAM_TYPE_VALUES } from "@/models/exam.ts";
import type { BasicSettings } from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/types.ts";
import { useConsecutiveExamNamesQuery } from "@/pages/(app)/exam/api/useConsecutiveExamNamesQuery.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { enumValueLabel } from "@/utils/enumValueLabel.ts";
import * as timeUtils from "@/utils/timeUtils.ts";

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

    const getSelectedConsecutiveExamName = computed<string>(() => {
        if (!consecutiveExamNames.value) {
            return "";
        }
        if (!basicSettings.value.followupId) {
            return "";
        }

        return (
            consecutiveExamNames.value.find(
                (entity) =>
                    entity.modelId === String(basicSettings.value.followupId),
            )?.name ?? ""
        );
    });

    const items = computed<KeyValueItem[]>(() => {
        const result: KeyValueItem[] = [
            {
                key: "name",
                type: "basic",
                label: i18n.global.t("examDetail.info.name"),
                value: {
                    type: "string",
                    value: basicSettings.value.quizName ?? "",
                },
            },
        ];

        if (examWithURL.value) {
            result.push({
                key: "description",
                type: "basic",
                label: i18n.global.t("examDetail.info.description"),
                value: {
                    type: "string",
                    value: basicSettings.value.quiz_description ?? "",
                },
            });
        }

        result.push({
            key: "startURL",
            type: "basic",
            label: i18n.global.t("examDetail.info.url"),
            value: {
                type: "link",
                value: basicSettings.value.quiz_start_url ?? "",
            },
        });

        result.push({
            key: "quizStartTime",
            type: "basic",
            label: i18n.global.t("examDetail.info.start"),
            value: {
                type: "string",
                value: timeUtils.formatDateToReadableDateTime(
                    basicSettings.value.quizStartTime,
                ),
            },
        });

        result.push({
            key: "quizEndTime",
            type: "basic",
            label: i18n.global.t("examDetail.info.end"),
            value: {
                type: "string",
                value: timeUtils.formatDateToReadableDateTime(
                    basicSettings.value.quizEndTime,
                ),
            },
        });

        result.push({
            key: "examType",
            type: "basic",
            label: i18n.global.t("examDetail.info.type"),
            value: {
                type: "string",
                value: enumValueLabel(
                    EXAM_TYPE_VALUES,
                    basicSettings.value.type,
                    (type) => i18n.global.t(type),
                ),
            },
        });

        result.push({
            key: "consecutiveExam",
            type: "basic",
            label: i18n.global.t("examDetail.info.consecutiveExam"),
            value: {
                type: "string",
                value: getSelectedConsecutiveExamName.value,
            },
        });

        result.push({
            key: "quitPassword",
            type: "basic",
            label: i18n.global.t("examDetail.info.quitPassword"),
            value: {
                type: "password",
                value: basicSettings.value.quitPassword ?? "",
            },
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
            value: {
                type: "boolean",
                value: basicSettings.value.screenProctoringEnabled,
            },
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

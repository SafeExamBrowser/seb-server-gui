import { computed, type Ref } from "vue";

import i18n from "@/i18n";
import { type Exam, EXAM_TYPE } from "@/models/exam.ts";
import type { ExamConfigurationMap } from "@/models/examConfigurationMap.ts";
import {
    type EntityRead,
    InvalidValue,
    isInvalidValue,
    writableOrThrow,
} from "@/models/invalidValue.ts";
import type {
    BasicSettings,
    BasicSettingsChanges,
} from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/types.ts";
import { BASIC_SETTINGS_BOX_I18N_KEY } from "@/pages/(app)/exam/[id]/invalidValuesArea.ts";
import { useActivateScreenProctoringMutation } from "@/pages/(app)/exam/api/useActivateScreenProctoringMutation.ts";
import { useEditExamConfigMappingMutation } from "@/pages/(app)/exam/api/useEditExamConfigMappingMutation.ts";
import { useEditExamMutation } from "@/pages/(app)/exam/api/useEditExamMutation.ts";
import { GUIAction } from "@/services/ability.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";
import { getScreenProctoringForExam } from "@/utils/clientGroup.ts";
import { editGate, type InvalidValuesArea } from "@/utils/invalidValues.ts";

import { useExamActionAccess } from "./useExamActionAccess.ts";

export const useBasicSettings = (
    examRead: Readonly<Ref<EntityRead<Exam> | undefined>>,
    examWithURL: Readonly<Ref<boolean>>,
    invalidValuesArea: Readonly<Ref<InvalidValuesArea>>,
    configMapping: Readonly<Ref<ExamConfigurationMap | undefined>>,
) => {
    const exam = computed(() => examRead.value?.entity);

    // The flag lives among the additional attributes. While they are invalid as a whole, it shows as
    // it came in, marked.
    const screenProctoringEnabled = computed(() => {
        const additionalAttributes = exam.value?.additionalAttributes;
        if (!isInvalidValue(additionalAttributes)) {
            return getScreenProctoringForExam(additionalAttributes).enabled;
        }

        const { raw, issue, reason } = additionalAttributes;
        const flag =
            typeof raw === "object" &&
            raw !== null &&
            "enableScreenProctoring" in raw
                ? raw.enableScreenProctoring
                : undefined;
        return new InvalidValue(flag, issue, reason);
    });

    const settings = computed<BasicSettings>(() => {
        return {
            quizName: exam.value?.quizName,
            quiz_description: exam.value?.quiz_description,
            quiz_start_url: exam.value?.quiz_start_url,
            quizStartTime: exam.value?.quizStartTime,
            quizEndTime: exam.value?.quizEndTime,
            type: exam.value?.type ?? EXAM_TYPE.UNDEFINED,
            followupId: exam.value?.followupId,
            quitPassword: exam.value?.quitPassword,
            encryptPassword: configMapping.value?.encryptSecret,
            screenProctoringEnabled: screenProctoringEnabled.value,
        };
    });

    const { hidden: editHidden, disabled: actionDisabled } =
        useExamActionAccess(exam, GUIAction.EDIT_BASIC_SETTINGS);

    // the save sends the whole exam back, so it waits for the invalid values its form can't fix
    const gate = computed(() =>
        editGate(
            invalidValuesArea.value,
            BASIC_SETTINGS_BOX_I18N_KEY,
            examRead.value,
        ),
    );
    const editDisabled = computed(
        () => actionDisabled.value || gate.value.disabled,
    );
    const editTooltip = computed(() => gate.value.tooltip);

    const { disabled: screenProctoringEditDisabled } = useExamActionAccess(
        exam,
        GUIAction.EDIT_SCREEN_PROCTORING,
    );

    const { mutateAsync: editConfigMapping, error: configMappingError } =
        useEditExamConfigMappingMutation();
    const { mutateAsync: editExam, error: examError } = useEditExamMutation();
    const { mutateAsync: activateScreenProctoring } =
        useActivateScreenProctoringMutation();

    const saveError = computed(() =>
        toAppErrorOrUndefined(examError.value ?? configMappingError.value),
    );

    // Rejects when the backend refuses the encryption password or the exam. A failed screen
    // proctoring activation only notifies: the rest is saved by then.
    const save = async (value: BasicSettingsChanges) => {
        const read = examRead.value;
        if (!read) {
            throw new Error("Exam is not loaded");
        }

        const screenProctoringChanged =
            value.screenProctoringEnabled !==
            settings.value.screenProctoringEnabled;

        const patch: Partial<Exam> = {};
        // An invalid value the user left as it was stays in the exam, so the save sends nothing:
        // it is never sent back, nor replaced by an empty value.
        const change = <K extends keyof Exam>(field: K, newValue: Exam[K]) => {
            const current = read.entity[field];
            if (
                isInvalidValue(current) &&
                (newValue === undefined || newValue === current.raw)
            ) {
                return;
            }
            patch[field] = newValue;
        };
        change("type", value.type);
        change("followupId", value.followupId);
        change("quitPassword", value.quitPassword);

        const additionalAttributes = read.entity.additionalAttributes;
        if (examWithURL.value && !isInvalidValue(additionalAttributes)) {
            change("quizName", value.quizName);
            change("quizStartTime", value.quizStartTime);
            change("quizEndTime", value.quizEndTime);
            patch.additionalAttributes = {
                ...additionalAttributes,
                quiz_description: value.quiz_description ?? "",
                quiz_start_url: value.quiz_start_url ?? "",
            };
        }

        // nothing is saved while the exam would send an invalid value back
        const exam = writableOrThrow(read, patch);

        // first update the start encryption password for exam configuration if changed
        const mapping = configMapping.value;
        if (mapping && mapping.encryptSecret !== value.encryptPassword) {
            await editConfigMapping({
                ...mapping,
                encryptSecret: value.encryptPassword,
                confirm_encrypt_secret: value.encryptPassword,
            });
        }

        // then update the exam with new exam data
        const saved = await editExam(exam);

        if (!screenProctoringChanged) {
            return saved;
        }

        try {
            await activateScreenProctoring({
                examId: exam.id,
                enable: value.screenProctoringEnabled,
            });
        } catch (error) {
            notify.serverError(error, {
                titleOverride: i18n.global.t(
                    "examDetail.boxes.basicSettings.errors.screenProctoringFailed",
                ),
            });
        }

        return saved;
    };

    return {
        settings,
        editHidden,
        editDisabled,
        editTooltip,
        screenProctoringEditDisabled,
        save,
        saveError,
    };
};

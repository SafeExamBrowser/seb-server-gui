import { computed, type Ref } from "vue";

import i18n from "@/i18n";
import { type Exam, EXAM_TYPE } from "@/models/exam.ts";
import type { ExamConfigurationMap } from "@/models/examConfigurationMap.ts";
import type { BasicSettings } from "@/pages/(app)/exam/[id]/components/BoxBasicSettings/types.ts";
import { useActivateScreenProctoringMutation } from "@/pages/(app)/exam/api/useActivateScreenProctoringMutation.ts";
import { useEditExamConfigMappingMutation } from "@/pages/(app)/exam/api/useEditExamConfigMappingMutation.ts";
import { useEditExamMutation } from "@/pages/(app)/exam/api/useEditExamMutation.ts";
import { GUIAction } from "@/services/ability.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";
import { getScreenProctoringForExam } from "@/utils/clientGroup.ts";

import { useExamActionAccess } from "./useExamActionAccess.ts";

export const useBasicSettings = (
    exam: Readonly<Ref<Exam | undefined>>,
    examWithURL: Readonly<Ref<boolean>>,
    configMapping: Readonly<Ref<ExamConfigurationMap | undefined>>,
) => {
    const settings = computed<BasicSettings>(() => ({
        quizName: exam.value?.quizName,
        quiz_description: exam.value?.quiz_description,
        quiz_start_url: exam.value?.quiz_start_url,
        quizStartTime: exam.value?.quizStartTime,
        quizEndTime: exam.value?.quizEndTime,
        type: exam.value?.type ?? EXAM_TYPE.UNDEFINED,
        followupId: exam.value?.followupId,
        quitPassword: exam.value?.quitPassword,
        encryptPassword: configMapping.value?.encryptSecret,
        screenProctoringEnabled: getScreenProctoringForExam(
            exam.value?.additionalAttributes,
        ).enabled,
    }));

    const { hidden: editHidden, disabled: editDisabled } = useExamActionAccess(
        exam,
        GUIAction.EDIT_BASIC_SETTINGS,
    );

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
    const save = async (value: BasicSettings) => {
        const current = exam.value;
        if (!current) {
            throw new Error("Exam is not loaded");
        }

        const screenProctoringChanged =
            value.screenProctoringEnabled !==
            settings.value.screenProctoringEnabled;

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
        const patch: Partial<Exam> = {
            type: value.type,
            followupId: value.followupId,
            quitPassword: value.quitPassword,
        };

        if (examWithURL.value) {
            patch.quizName = value.quizName;
            patch.quizStartTime = value.quizStartTime;
            patch.quizEndTime = value.quizEndTime;
            patch.additionalAttributes = {
                ...current.additionalAttributes,
                quiz_description: value.quiz_description ?? "",
                quiz_start_url: value.quiz_start_url ?? "",
            };
        }

        const saved = await editExam({ ...current, ...patch });

        if (!screenProctoringChanged) {
            return saved;
        }

        try {
            await activateScreenProctoring({
                examId: saved.id,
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
        screenProctoringEditDisabled,
        save,
        saveError,
    };
};

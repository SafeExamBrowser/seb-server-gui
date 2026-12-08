import { computed, type Ref } from "vue";

import { useSupervisors } from "@/composables/useSupervisors.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import { type Exam, EXAM_TYPE_VALUES } from "@/models/exam.ts";
import { useEditExamMutation } from "@/pages/(app)/exam/api/useEditExamMutation.ts";
import { GUIAction } from "@/services/ability.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";

import { useExamActionAccess } from "./useExamActionAccess.ts";

export const useSupervisorsBox = (exam: Readonly<Ref<Exam | undefined>>) => {
    const {
        data: supervisors,
        isLoading: loading,
        error: supervisorsQueryError,
    } = useSupervisors();
    const error = computed(() =>
        toAppErrorOrUndefined(supervisorsQueryError.value),
    );

    const availableSupervisors = computed(() => supervisors.value ?? []);

    const selectedSupervisorIds = computed(() => exam.value?.supporter ?? []);

    const { hidden: editHidden, disabled: actionDisabled } =
        useExamActionAccess(exam, GUIAction.EDIT_SUPERVISORS);
    // the save sends the whole exam back, which it can't with a type this GUI doesn't know
    const editDisabled = computed(
        () =>
            actionDisabled.value ||
            !exam.value ||
            !isKnownEnumValue(EXAM_TYPE_VALUES, exam.value.type),
    );

    const { mutateAsync: editExam } = useEditExamMutation();

    const handleChange = async (ids: string[]) => {
        if (!exam.value) {
            return;
        }

        try {
            await editExam({ ...exam.value, supporter: ids });
        } catch (saveError) {
            notify.serverError(saveError, { contextLabel: "exam" });
        }
    };

    return {
        availableSupervisors,
        selectedSupervisorIds,
        editHidden,
        editDisabled,
        handleChange,
        loading,
        error,
    };
};

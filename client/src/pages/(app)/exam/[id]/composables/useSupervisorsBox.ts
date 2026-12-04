import { computed, type Ref } from "vue";

import { useSupervisors } from "@/composables/useSupervisors.ts";
import type { Exam } from "@/models/exam.ts";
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

    const { hidden: editHidden, disabled: editDisabled } = useExamActionAccess(
        exam,
        GUIAction.EDIT_SUPERVISORS,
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

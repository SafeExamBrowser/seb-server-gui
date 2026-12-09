import { computed, type Ref } from "vue";

import { useSupervisors } from "@/composables/useSupervisors.ts";
import type { Exam } from "@/models/exam.ts";
import { type EntityRead, writableOrThrow } from "@/models/invalidValue.ts";
import { SUPERVISORS_BOX_I18N_KEY } from "@/pages/(app)/exam/[id]/invalidValuesArea.ts";
import { useEditExamMutation } from "@/pages/(app)/exam/api/useEditExamMutation.ts";
import { GUIAction } from "@/services/ability.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";
import { editGate, type InvalidValuesArea } from "@/utils/invalidValues.ts";

import { useExamActionAccess } from "./useExamActionAccess.ts";

export const useSupervisorsBox = (
    examRead: Readonly<Ref<EntityRead<Exam> | undefined>>,
    invalidValuesArea: Readonly<Ref<InvalidValuesArea>>,
) => {
    const exam = computed(() => examRead.value?.entity);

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
    // the save sends the whole exam back, so it waits for the invalid values it can't fix
    const gate = computed(() =>
        editGate(
            invalidValuesArea.value,
            SUPERVISORS_BOX_I18N_KEY,
            examRead.value,
        ),
    );
    const editDisabled = computed(
        () => actionDisabled.value || !exam.value || gate.value.disabled,
    );
    const editTooltip = computed(() => gate.value.tooltip);

    const { mutateAsync: editExam } = useEditExamMutation();

    const handleChange = async (ids: string[]) => {
        const read = examRead.value;
        if (!read) {
            return;
        }

        try {
            await editExam(writableOrThrow(read, { supporter: ids }));
        } catch (saveError) {
            notify.serverError(saveError, { contextLabel: "exam" });
        }
    };

    return {
        availableSupervisors,
        selectedSupervisorIds,
        editHidden,
        editDisabled,
        editTooltip,
        handleChange,
        loading,
        error,
    };
};

import { computed, type Ref } from "vue";

import type { Exam } from "@/models/exam.ts";
import type { Readable } from "@/models/invalidValue.ts";
import { GUIAction, useAbilities } from "@/services/ability.ts";

// Privilege hides the control entirely; the exam's status only disables it.
export const useExamActionAccess = (
    exam: Readonly<Ref<Readable<Exam> | undefined>>,
    action: GUIAction,
) => {
    const ability = useAbilities();

    const hidden = computed(() => !ability.canDo(action));
    const disabled = computed(
        () => !ability.canDoExamAction(action, exam.value),
    );

    return { hidden, disabled };
};

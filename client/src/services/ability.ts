import { computed } from "vue";

import { useCurrentUserQuery } from "@/composables/useCurrentUser";
import { useGuiAbilitiesQuery } from "@/composables/useGuiAbilities";
import { type Exam, EXAM_STATUS, type ExamStatus } from "@/models/exam.ts";
import { GUIAction, GUIComponent } from "@/models/guiAbilities";
import { isInvalidValue, type Readable } from "@/models/invalidValue.ts";

export { GUIAction, GUIComponent };

// NOTE: anhefti, This acts as the Ability-Interface and should be used in generic components
export type AbilityLike = {
    canView: (component: GUIComponent) => boolean;
    canDo: (action: GUIAction) => boolean;
    isExamSupporter: (exam: Exam) => boolean;
    canDoExamAction: (action: GUIAction, exam?: Readable<Exam>) => boolean;
};

const examStatusActions = new Map<ExamStatus, Set<GUIAction>>();

// -----------------------------------------------------------------------
// Exam Status ability mapping (SEBSERV-685)

// EXAM_STATUS.UP_COMING
examStatusActions.set(
    EXAM_STATUS.UP_COMING,
    new Set<GUIAction>([
        GUIAction.EDIT_BASIC_SETTINGS,
        GUIAction.DELETE_EXAM,
        GUIAction.APPLY_DISABLE_TEST_RUN,
        GUIAction.DOWNLOAD_EXAM_CONNECTION,
        GUIAction.SHOW_SEB_KEYS,
        GUIAction.EDIT_SCREEN_PROCTORING,
        GUIAction.EDIT_FULL_SEB_SETTINGS,
        GUIAction.EDIT_RESTRICTED_SEB_SETTINGS,
        GUIAction.EDIT_SUPERVISORS,
        GUIAction.EDIT_INDICATORS,
        GUIAction.EDIT_CLIENT_GROUPS,
        GUIAction.APPLY_SEB_LOCK,
    ]),
);

// EXAM_STATUS.TEST_RUN
examStatusActions.set(
    EXAM_STATUS.TEST_RUN,
    new Set<GUIAction>([
        GUIAction.EDIT_BASIC_SETTINGS,
        GUIAction.DELETE_EXAM,
        GUIAction.APPLY_DISABLE_TEST_RUN,
        GUIAction.DOWNLOAD_EXAM_CONNECTION,
        GUIAction.SHOW_SEB_KEYS,
        GUIAction.EDIT_SCREEN_PROCTORING,
        GUIAction.EDIT_FULL_SEB_SETTINGS,
        GUIAction.EDIT_RESTRICTED_SEB_SETTINGS,
        GUIAction.EDIT_SUPERVISORS,
        GUIAction.EDIT_INDICATORS,
        GUIAction.EDIT_CLIENT_GROUPS,
        GUIAction.APPLY_SEB_LOCK,
    ]),
);

// EXAM_STATUS.RUNNING
examStatusActions.set(
    EXAM_STATUS.RUNNING,
    new Set<GUIAction>([
        GUIAction.EDIT_BASIC_SETTINGS,
        GUIAction.DELETE_EXAM,
        GUIAction.DOWNLOAD_EXAM_CONNECTION,
        GUIAction.SHOW_SEB_KEYS,
        GUIAction.EDIT_SCREEN_PROCTORING,
        GUIAction.EDIT_FULL_SEB_SETTINGS,
        GUIAction.EDIT_RESTRICTED_SEB_SETTINGS,
        GUIAction.EDIT_SUPERVISORS,
        GUIAction.EDIT_INDICATORS,
        GUIAction.EDIT_CLIENT_GROUPS,
        GUIAction.APPLY_SEB_LOCK,
    ]),
);

// EXAM_STATUS.FINISHED
examStatusActions.set(
    EXAM_STATUS.FINISHED,
    new Set<GUIAction>([
        GUIAction.EDIT_BASIC_SETTINGS,
        GUIAction.DELETE_EXAM,
        GUIAction.DOWNLOAD_EXAM_CONNECTION,
        GUIAction.EDIT_SUPERVISORS,
        GUIAction.APPLY_SEB_LOCK,
        GUIAction.SHOW_FINISHED_EXAM_DATA,
    ]),
);

// EXAM_STATUS.ARCHIVED
examStatusActions.set(
    EXAM_STATUS.ARCHIVED,
    new Set<GUIAction>([
        GUIAction.DELETE_EXAM,
        GUIAction.SHOW_FINISHED_EXAM_DATA,
        GUIAction.EXCLUDE_FROM_DELETION,
    ]),
);

export const useAbilities = () => {
    const { data: currentUser } = useCurrentUserQuery();
    const { data: guiAbilities } = useGuiAbilitiesQuery();

    const viewableComponents = computed(
        () => new Set<string>(guiAbilities.value?.components),
    );
    const allowedActions = computed(
        () => new Set<string>(guiAbilities.value?.actions),
    );

    function canView(view: GUIComponent): boolean {
        return viewableComponents.value.has(view);
    }

    function canDo(action: GUIAction): boolean {
        return allowedActions.value.has(action);
    }

    // This would be for special case, when we need to know if a user has Exam access on Exam supporter mapping
    function isExamSupporter(exam: Exam): boolean {
        const user = currentUser.value;
        if (user == null) return false;

        // check if the user is assigned as supporter
        return exam.supporter?.includes(user.uuid) ?? false;
    }

    function canDoExamAction(
        action: GUIAction,
        exam?: Readable<Exam>,
    ): boolean {
        if (exam === undefined) {
            return false;
        }

        const user = currentUser.value;
        if (user == null) return false;
        if (
            isInvalidValue(exam.institutionId) ||
            user.institutionId != exam.institutionId
        ) {
            return false;
        }

        if (!canDo(action)) {
            return false;
        }

        // an invalid status, e.g. one this GUI doesn't know, allows no action
        if (isInvalidValue(exam.status)) {
            return false;
        }

        const statusSet = examStatusActions.get(exam.status);
        if (statusSet) {
            return statusSet.has(action);
        }

        return false;
    }

    return {
        canView,
        canDo,
        isExamSupporter,
        canDoExamAction,
    };
};

// In the pages or in the code we can then just use this like

// in components... :disabled="!canDo(GUIAction.DELETE_EXAM)"
// in code... if (canDo(GUIAction.DELETE_EXAM)) ...
// for special cases: :disabled="!(canDo(GUIAction.EDIT_BASIC_SETTINGS) || isExamSupporter(exam))"

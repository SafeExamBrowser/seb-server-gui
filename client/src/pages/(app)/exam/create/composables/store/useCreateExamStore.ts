import { defineStore } from "pinia";
import { computed, ref, watchEffect } from "vue";

import { StepItem } from "@/components/widgets/stepperVertical/types.ts";
import i18n from "@/i18n";
import { isHandledClientGroup } from "@/models/clientGroup.ts";
import {
    EXAM_TYPE,
    type ExamCreate,
    type ExamWithURLCreate,
} from "@/models/exam.ts";
import { knownExamType } from "@/models/examTemplate.ts";
import { useStepAssessmentToolStore } from "@/pages/(app)/exam/create/components/stepAssessmentTool/composables/store/useStepAssessmentToolStore.ts";
import { useStepClientGroupsStore } from "@/pages/(app)/exam/create/components/stepClientGroups/composables/store/useStepClientGroupsStore.ts";
import { useStepExamTemplateStore } from "@/pages/(app)/exam/create/components/stepExamTemplate/composables/store/useStepExamTemplateStore.ts";
import { useStepQuitPasswordStore } from "@/pages/(app)/exam/create/components/stepQuitPassword/composables/store/useStepQuitPasswordStore.ts";
import { useStepQuizStore } from "@/pages/(app)/exam/create/components/stepQuiz/composables/store/useStepQuizStore.ts";
import { useStepSupervisorsStore } from "@/pages/(app)/exam/create/components/stepSupervisors/composables/store/useStepSupervisorsStore.ts";
import { useStepWithURLStore } from "@/pages/(app)/exam/create/components/stepWithURL/composables/store/useStepWithURLStore";
import { StepItemCreateExam } from "@/pages/(app)/exam/create/types/types.ts";
import { getTimestampFromDateAndTime } from "@/utils/timeUtils";

const staticStepData = [
    {
        componentName: "StepAssessmentTool" as const,
        i18nKey: "createExam.steps.assessmentTool.title",
    },
    {
        componentName: "StepQuiz" as const,
        i18nKey: "createExam.steps.quiz.title",
    },
    {
        componentName: "StepWithURL" as const,
        i18nKey: "createExam.steps.withURL.title",
    },
    {
        componentName: "StepExamTemplate" as const,
        i18nKey: "createExam.steps.examTemplate.title",
    },
    {
        componentName: "StepClientGroups" as const,
        i18nKey: "createExam.steps.clientGroups.title",
    },
    {
        componentName: "StepSupervisors" as const,
        i18nKey: "createExam.steps.supervisors.title",
    },
    {
        componentName: "StepQuitPassword" as const,
        i18nKey: "createExam.steps.quitPassword.title",
    },
    {
        componentName: "StepSummary" as const,
        i18nKey: "createExam.steps.summary.title",
    },
];

const isStepReady = (
    stepName: StepItemCreateExam["componentName"],
    stepAssessmentToolStore: ReturnType<typeof useStepAssessmentToolStore>,
    stepQuizStore: ReturnType<typeof useStepQuizStore>,
    stepWithURL: ReturnType<typeof useStepWithURLStore>,
    stepExamTemplateStore: ReturnType<typeof useStepExamTemplateStore>,
    stepSupervisorsStore: ReturnType<typeof useStepSupervisorsStore>,
) => {
    switch (stepName) {
        case "StepAssessmentTool":
            return stepAssessmentToolStore.isReady;
        case "StepQuiz":
            return stepQuizStore.isReady;
        case "StepWithURL":
            return stepWithURL.isReady;
        case "StepExamTemplate":
            return stepExamTemplateStore.isReady;
        case "StepClientGroups":
            return true;
        case "StepSupervisors":
            return stepSupervisorsStore.isReady;
        case "StepQuitPassword":
            return true;
        case "StepSummary":
            return true;
        default:
            return stepName satisfies never;
    }
};

const getInitialState = () => ({
    currentStepIndex: 0,
});

export const useCreateExamStore = defineStore("createExam", () => {
    const createWithURL = ref<boolean>(false);

    const stepAssessmentToolStore = useStepAssessmentToolStore();
    const stepQuizStore = useStepQuizStore();
    const stepWithURL = useStepWithURLStore();
    const stepExamTemplateStore = useStepExamTemplateStore();
    const stepClientGroupsStore = useStepClientGroupsStore();
    const stepSupervisorsStore = useStepSupervisorsStore();
    const stepQuitPasswordStore = useStepQuitPasswordStore();

    const currentStepIndex = ref(getInitialState().currentStepIndex);

    const visibleStepData = computed(() => {
        const clientGroupCount =
            stepExamTemplateStore.selectedExamTemplate?.CLIENT_GROUP_TEMPLATES.filter(
                isHandledClientGroup,
            ).length ?? 0;
        const assessmentToolCount =
            stepAssessmentToolStore.assessmentTools?.length ?? 0;
        const withURL = createWithURL.value;

        return staticStepData.filter((step) => {
            if (step.componentName === "StepAssessmentTool") {
                if (withURL) {
                    return false;
                }
                return assessmentToolCount !== 1;
            }
            if (step.componentName === "StepQuiz" && withURL) {
                return false;
            }
            if (step.componentName === "StepWithURL" && !withURL) {
                return false;
            }
            if (step.componentName === "StepClientGroups") {
                return clientGroupCount > 0;
            }
            return true;
        });
    });

    // a refetch of the assessment tools can shrink the visible steps while a
    // draft from a previous visit still points past the end - clamp the index
    // so the currentStep computed below cannot throw
    watchEffect(() => {
        const maxStepIndex = visibleStepData.value.length - 1;
        if (currentStepIndex.value > maxStepIndex) {
            currentStepIndex.value = maxStepIndex;
        }
    });

    const stepperModel = computed<StepItem[]>(() =>
        visibleStepData.value.map((step, index) => ({
            title: i18n.global.t(step.i18nKey),
            nextStepEnabled: isStepReady(
                step.componentName,
                stepAssessmentToolStore,
                stepQuizStore,
                stepWithURL,
                stepExamTemplateStore,
                stepSupervisorsStore,
            ),
            value: index,
        })),
    );

    const currentStep = computed<StepItemCreateExam>(() => {
        const step = visibleStepData.value.at(currentStepIndex.value);

        if (!step) {
            throw new Error("Step not found");
        }

        return {
            componentName: step.componentName,
            title: i18n.global.t(step.i18nKey),
        };
    });

    const selectedClientGroupIds = computed(() =>
        stepClientGroupsStore.selectedClientGroups.map((group) => group.id),
    );

    // the create body names the institution; the stepper passes the user's
    const createExamPayload = (institutionId: number): ExamCreate => {
        const quiz = stepQuizStore.selectedQuiz;
        const examTemplate = stepExamTemplateStore.selectedExamTemplate;

        if (!quiz || !examTemplate || examTemplate.id === undefined) {
            throw new Error(
                "Cannot assemble create exam payload before quiz and template are selected",
            );
        }

        return {
            institutionId,
            externalId: quiz.quiz_id,
            lms_setup_id: quiz.lms_setup_id,
            quiz_id: quiz.quiz_id,
            examTemplateId: examTemplate.id,
            type: knownExamType(examTemplate.examType) ?? EXAM_TYPE.UNDEFINED,
            quitPassword: stepQuitPasswordStore.quitPassword,
            supporter: stepSupervisorsStore.selectedSupervisorIds,
            clientGroupIds: selectedClientGroupIds.value,
        };
    };

    const createExamWithURLPayload = (
        institutionId: number,
    ): ExamWithURLCreate => {
        const examTemplate = stepExamTemplateStore.selectedExamTemplate;
        const examName = stepWithURL.examName;
        const timeRange = stepWithURL.timeRange;
        const examURL = stepWithURL.examURL;

        if (
            !examName ||
            !examTemplate ||
            examTemplate.id === undefined ||
            !timeRange ||
            !examURL
        ) {
            throw new Error(
                "Cannot assemble create exam payload before quiz and template are selected",
            );
        }

        const fromTimestamp = getTimestampFromDateAndTime(
            timeRange.fromDate,
            timeRange.fromTime,
        );
        const toTimestamp = getTimestampFromDateAndTime(
            timeRange.toDate,
            timeRange.toTime,
        );

        return {
            institutionId,
            // the backend generates an external id only when none is sent
            externalId: crypto.randomUUID(),
            quizName: examName,
            quiz_description: stepWithURL.examDescription,
            quizStartTime: new Date(fromTimestamp),
            quizEndTime: new Date(toTimestamp),
            quiz_start_url: examURL,
            examTemplateId: examTemplate.id,
            type: knownExamType(examTemplate.examType) ?? EXAM_TYPE.UNDEFINED,
            quitPassword: stepQuitPasswordStore.quitPassword,
            supporter: stepSupervisorsStore.selectedSupervisorIds,
            clientGroupIds: selectedClientGroupIds.value,
        };
    };

    const increaseCurrentStepIndex = () => {
        if (currentStepIndex.value < visibleStepData.value.length - 1) {
            currentStepIndex.value++;
        }
    };

    const decreaseCurrentStepIndex = () => {
        if (currentStepIndex.value > 0) {
            currentStepIndex.value--;
        }
    };

    const initStore = (withURL: boolean): boolean => {
        // if we use the same exam creation method, we do not reset the store
        if (createWithURL.value == withURL) {
            return withURL;
        }

        // otherwise we reset the store and set new exam create method
        $reset();
        createWithURL.value = withURL;
        return withURL;
    };

    const $reset = () => {
        createWithURL.value = false;
        currentStepIndex.value = getInitialState().currentStepIndex;

        stepAssessmentToolStore.$reset();
        stepQuizStore.$reset();
        stepWithURL.$reset();
        stepExamTemplateStore.$reset();
        stepClientGroupsStore.$reset();
        stepSupervisorsStore.$reset();
        stepQuitPasswordStore.$reset();
    };

    return {
        createWithURL,
        currentStepIndex: computed(() => currentStepIndex.value),
        stepperModel,
        currentStep,
        createExamPayload,
        createExamWithURLPayload,

        increaseCurrentStepIndex,
        decreaseCurrentStepIndex,
        initStore,
        $reset,
    };
});

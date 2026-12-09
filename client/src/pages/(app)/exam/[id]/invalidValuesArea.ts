import type { Exam } from "@/models/exam.ts";
import type { InvalidValuesArea } from "@/utils/invalidValues.ts";

export const BASIC_SETTINGS_BOX_I18N_KEY =
    "examDetail.boxes.basicSettings.title";
export const SUPERVISORS_BOX_I18N_KEY = "boxSupervisors.title";

// The labels the exam detail page shows; every other field goes by its wire name. Only exams
// without an assessment tool show their description.
export const examFieldLabelI18nKeys = (examWithURL: boolean) =>
    ({
        quizName: "examDetail.info.name",
        ...(examWithURL
            ? { quiz_description: "examDetail.info.description" }
            : {}),
        quiz_start_url: "examDetail.info.url",
        quizStartTime: "examDetail.info.start",
        quizEndTime: "examDetail.info.end",
        type: "examDetail.info.type",
        status: "examDetail.info.status",
        followupId: "examDetail.info.consecutiveExam",
        quitPassword: "examDetail.info.quitPassword",
        supporter: "boxSupervisors.title",
        examTemplateId: "examDetail.sidePanel.createdWithTemplate",
    }) satisfies Partial<Record<keyof Exam, string>>;

// The fields the Basic Settings box edits.
const basicSettingsFixIn = (examWithURL: boolean) =>
    ({
        type: BASIC_SETTINGS_BOX_I18N_KEY,
        followupId: BASIC_SETTINGS_BOX_I18N_KEY,
        quitPassword: BASIC_SETTINGS_BOX_I18N_KEY,
        ...(examWithURL
            ? {
                  quizName: BASIC_SETTINGS_BOX_I18N_KEY,
                  quiz_description: BASIC_SETTINGS_BOX_I18N_KEY,
                  quiz_start_url: BASIC_SETTINGS_BOX_I18N_KEY,
                  quizStartTime: BASIC_SETTINGS_BOX_I18N_KEY,
                  quizEndTime: BASIC_SETTINGS_BOX_I18N_KEY,
              }
            : {}),
    }) satisfies Partial<Record<keyof Exam, string>>;

// Where to fix each field: in the box that edits it, if the user can open that box (privilege and
// the exam's status). Every other field, e.g. status, owner or additionalAttributes (which no form
// rewrites as a whole), can't be fixed in the GUI. Both boxes save the whole exam.
export const examInvalidValuesArea = (
    examWithURL: boolean,
    opens: { basicSettings: boolean; supervisors: boolean },
): InvalidValuesArea => ({
    fixIn: {
        ...(opens.basicSettings ? basicSettingsFixIn(examWithURL) : {}),
        ...(opens.supervisors ? { supporter: SUPERVISORS_BOX_I18N_KEY } : {}),
    },
    labels: examFieldLabelI18nKeys(examWithURL),
});

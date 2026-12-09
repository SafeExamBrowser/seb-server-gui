import type { Exam } from "@/models/exam.ts";
import type { InvalidValue, Readable } from "@/models/invalidValue.ts";

type BasicSettingsField =
    | "quizName"
    | "quiz_description"
    | "quiz_start_url"
    | "quizStartTime"
    | "quizEndTime"
    | "type"
    | "followupId"
    | "quitPassword";

// what the box shows: a field the GUI wouldn't accept holds an InvalidValue
export type BasicSettings = Pick<Readable<Exam>, BasicSettingsField> & {
    encryptPassword?: string;
    screenProctoringEnabled: boolean | InvalidValue;
};

// what the edit dialog saves
export type BasicSettingsChanges = Pick<Exam, BasicSettingsField> & {
    encryptPassword?: string;
    screenProctoringEnabled: boolean;
};

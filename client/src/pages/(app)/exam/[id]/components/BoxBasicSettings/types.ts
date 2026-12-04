import type { Exam } from "@/models/exam.ts";

export type BasicSettings = Pick<
    Exam,
    | "quizName"
    | "quiz_description"
    | "quiz_start_url"
    | "quizStartTime"
    | "quizEndTime"
    | "type"
    | "followupId"
    | "quitPassword"
> & {
    encryptPassword?: string;
    screenProctoringEnabled: boolean;
};

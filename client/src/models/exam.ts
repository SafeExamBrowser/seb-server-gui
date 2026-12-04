import { z } from "zod";

import {
    zEntityName,
    zExam,
    zPageExam,
} from "@/api/seb-server/generated/hey-api/zod.gen.ts";
import { isoDateTimeCodec, requiredInt } from "@/models/codecs.ts";

// The backend reads and writes exams with the same Exam class, so the wire marks the status optional
// (a create derives it from the times), but every response carries one.
const requiredStatus = z.codec(
    zExam.shape.status,
    zExam.shape.status.unwrap(),
    {
        decode: (status) => {
            if (status === undefined) {
                throw new Error("Exam response is missing its status");
            }
            return status;
        },
        encode: (status) => status,
    },
);

// The whole exam: the edit sends it back as it was read, with the changes applied.
export const examSchema = zExam.extend({
    id: requiredInt(zExam.shape.id, "Exam response is missing its id"),
    status: requiredStatus,
    quizStartTime: isoDateTimeCodec.optional(),
    quizEndTime: isoDateTimeCodec.optional(),
});
export type Exam = z.infer<typeof examSchema>;

export const EXAM_STATUS = zExam.shape.status.unwrap().enum;
export const EXAM_TYPE = zExam.shape.type.enum;

export const examListItemSchema = examSchema.pick({
    id: true,
    quizName: true,
    type: true,
    status: true,
    quizStartTime: true,
    quizEndTime: true,
    excludeFromDeletion: true,
});
export type ExamListItem = z.infer<typeof examListItemSchema>;

export const examPageSchema = zPageExam
    .pick({
        number_of_pages: true,
        page_number: true,
        page_size: true,
        sort: true,
    })
    .extend({
        content: z.array(examListItemSchema).optional(),
    });
export type ExamPage = z.infer<typeof examPageSchema>;

// an exam that can follow up on another one (the consecutive exam)
export const examNameSchema = zEntityName.pick({
    modelId: true,
    name: true,
});
export type ExamName = z.infer<typeof examNameSchema>;
